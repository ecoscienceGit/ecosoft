// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 超级管理员 OpenID（拥有所有权限，无法被删除）
const SUPER_ADMIN = 'oJ9gV7XLsYKhyR6n8KGBEGEXHH2w'

// 检查是否为管理员
async function isAdmin(openid) {
  // 超级管理员直接通过
  if (openid === SUPER_ADMIN) {
    return {
      isAdmin: true,
      isSuperAdmin: true
    }
  }
  
  try {
    // 查询数据库中的管理员列表
    const result = await db.collection('admins').where({
      openid: openid,
      status: 'active'
    }).get()
    
    return {
      isAdmin: result.data.length > 0,
      isSuperAdmin: false
    }
  } catch (err) {
    console.error('检查管理员失败:', err)
    return {
      isAdmin: false,
      isSuperAdmin: false
    }
  }
}

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { action } = event
  
  // 检查管理员权限
  const adminInfo = await isAdmin(wxContext.OPENID)
  
  if (!adminInfo.isAdmin) {
    return {
      success: false,
      message: '无权限访问，仅管理员可使用此功能',
      isAdmin: false
    }
  }
  
  try {
    // 根据不同的操作执行不同的逻辑
    switch (action) {
      case 'getAdmins':
        // 获取管理员列表（仅超级管理员）
        return await getAdmins(adminInfo)
      
      case 'addAdmin':
        // 添加管理员（仅超级管理员）
        return await addAdmin(event.openid, adminInfo)
      
      case 'removeAdmin':
        // 删除管理员（仅超级管理员）
        return await removeAdmin(event.adminId, adminInfo)
      
      default:
        // 默认：获取用户列表
        return await getUsers(adminInfo)
    }
  } catch (err) {
    console.error('云函数执行失败:', err)
    return {
      success: false,
      error: err.message
    }
  }
}

// 获取用户列表
async function getUsers(adminInfo) {
  const result = await db.collection('users')
    .field({
      _openid: true,
      nickName: true,
      email: true,
      phone: true
    })
    .get()
  
  if (result.data.length === 0) {
    return {
      success: false,
      message: '没有用户数据',
      isAdmin: true,
      isSuperAdmin: adminInfo.isSuperAdmin
    }
  }
  
  // 生成CSV格式
  const csvHeader = 'OpenID,昵称,邮箱,电话\n'
  const csvRows = result.data.map(user => {
    return `"${user._openid || ''}","${user.nickName || ''}","${user.email || ''}","${user.phone || ''}"`
  }).join('\n')
  
  const csvContent = csvHeader + csvRows
  
  return {
    success: true,
    isAdmin: true,
    isSuperAdmin: adminInfo.isSuperAdmin,
    totalUsers: result.data.length,
    csvContent: csvContent,
    data: result.data
  }
}

// 获取管理员列表
async function getAdmins(adminInfo) {
  if (!adminInfo.isSuperAdmin) {
    return {
      success: false,
      message: '仅超级管理员可以查看管理员列表'
    }
  }
  
  const result = await db.collection('admins')
    .where({
      status: 'active'
    })
    .get()
  
  // 添加超级管理员到列表
  const admins = [
    {
      _id: 'super_admin',
      openid: SUPER_ADMIN,
      isSuperAdmin: true,
      status: 'active',
      addTime: '系统内置'
    },
    ...result.data
  ]
  
  return {
    success: true,
    admins: admins
  }
}

// 添加管理员
async function addAdmin(openid, adminInfo) {
  console.log('===== 开始添加管理员 =====')
  console.log('要添加的 OpenID:', openid)
  console.log('操作者信息:', adminInfo)
  
  if (!adminInfo.isSuperAdmin) {
    console.log('❌ 权限不足，不是超级管理员')
    return {
      success: false,
      message: '仅超级管理员可以添加管理员'
    }
  }
  
  if (!openid) {
    console.log('❌ OpenID 为空')
    return {
      success: false,
      message: 'OpenID 不能为空'
    }
  }
  
  try {
    // 检查是否已经是管理员（包括已删除的）
    console.log('检查是否已存在...')
    const existResult = await db.collection('admins').where({
      openid: openid
    }).get()
    
    console.log('查询结果:', existResult)
    
    if (existResult.data.length > 0) {
      // 如果之前被删除了，恢复状态
      const existAdmin = existResult.data[0]
      if (existAdmin.status === 'deleted') {
        console.log('发现已删除的管理员，恢复状态...')
        await db.collection('admins').doc(existAdmin._id).update({
          data: {
            status: 'active',
            restoreTime: db.serverDate(),
            restoreBy: 'super_admin'
          }
        })
        console.log('✅ 管理员状态已恢复')
        return {
          success: true,
          message: '管理员权限已恢复',
          _id: existAdmin._id
        }
      } else {
        console.log('❌ 该用户已经是活跃管理员')
        return {
          success: false,
          message: '该用户已经是管理员'
        }
      }
    }
    
    // 添加到管理员列表
    console.log('添加新管理员到数据库...')
    const addResult = await db.collection('admins').add({
      data: {
        openid: openid,
        status: 'active',
        addTime: db.serverDate(),
        addBy: 'super_admin'
      }
    })
    
    console.log('✅ 添加管理员成功，结果:', addResult)
    
    return {
      success: true,
      message: '添加管理员成功',
      _id: addResult._id
    }
  } catch (err) {
    console.error('❌ 添加管理员失败，错误:', err)
    return {
      success: false,
      message: '添加失败：' + err.message,
      error: err.toString()
    }
  }
}

// 删除管理员
async function removeAdmin(adminId, adminInfo) {
  if (!adminInfo.isSuperAdmin) {
    return {
      success: false,
      message: '仅超级管理员可以删除管理员'
    }
  }
  
  if (!adminId) {
    return {
      success: false,
      message: '管理员ID不能为空'
    }
  }
  
  // 不能删除超级管理员
  if (adminId === 'super_admin') {
    return {
      success: false,
      message: '不能删除超级管理员'
    }
  }
  
  // 更新状态为已删除
  await db.collection('admins').doc(adminId).update({
    data: {
      status: 'deleted',
      deleteTime: db.serverDate()
    }
  })
  
  return {
    success: true,
    message: '删除管理员成功'
  }
}

