// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 超级管理员 OpenID（需要替换为实际的 OpenID）
const SUPER_ADMIN_OPENID = 'oJ9gV7XLsYKhyR6n8KGBEGEXHH2w'

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const action = event.action

  console.log('团队管理云函数被调用:', { openid, action })

  try {
    // 检查管理员权限
    if (action === 'checkAdmin') {
      return await checkAdmin(openid)
    }

    // 获取团队成员（所有人可见）
    if (action === 'getMembers') {
      return await getMembers()
    }

    // 以下操作需要管理员权限
    const adminCheck = await checkAdmin(openid)
    if (!adminCheck.isAdmin) {
      return {
        success: false,
        message: '无权限执行此操作'
      }
    }

    switch (action) {
      case 'addMember':
        return await addMember(event.member)
      case 'updateMember':
        return await updateMember(event.memberId, event.member)
      case 'deleteMember':
        return await deleteMember(event.memberId)
      default:
        return {
          success: false,
          message: '未知操作'
        }
    }
  } catch (err) {
    console.error('云函数执行失败:', err)
    return {
      success: false,
      message: '操作失败',
      error: err.message
    }
  }
}

// 检查管理员权限
async function checkAdmin(openid) {
  try {
    // 检查是否是超级管理员
    if (openid === SUPER_ADMIN_OPENID) {
      console.log('✅ 超级管理员')
      return {
        success: true,
        isAdmin: true,
        isSuperAdmin: true
      }
    }

    // 检查是否在管理员表中
    const adminResult = await db.collection('admins')
      .where({
        openid: openid
      })
      .get()

    const isAdmin = adminResult.data && adminResult.data.length > 0

    console.log(isAdmin ? '✅ 普通管理员' : '❌ 非管理员')

    return {
      success: true,
      isAdmin: isAdmin,
      isSuperAdmin: false
    }
  } catch (err) {
    console.error('检查管理员权限失败:', err)
    return {
      success: false,
      isAdmin: false,
      isSuperAdmin: false
    }
  }
}

// 获取所有团队成员
async function getMembers() {
  try {
    const result = await db.collection('team_members')
      .orderBy('createTime', 'desc')
      .get()

    console.log(`✅ 获取团队成员成功，共 ${result.data.length} 个`)

    return {
      success: true,
      data: result.data
    }
  } catch (err) {
    console.error('获取团队成员失败:', err)
    return {
      success: false,
      message: '获取团队成员失败',
      error: err.message
    }
  }
}

// 添加团队成员
async function addMember(member) {
  try {
    const result = await db.collection('team_members').add({
      data: {
        name: member.name,
        position: member.position,
        description: member.description,
        avatarUrl: member.avatarUrl || '',
        createTime: db.serverDate(),
        updateTime: db.serverDate()
      }
    })

    console.log('✅ 添加团队成员成功:', result._id)

    return {
      success: true,
      message: '添加成功',
      id: result._id
    }
  } catch (err) {
    console.error('添加团队成员失败:', err)
    return {
      success: false,
      message: '添加失败',
      error: err.message
    }
  }
}

// 更新团队成员
async function updateMember(memberId, member) {
  try {
    const result = await db.collection('team_members').doc(memberId).update({
      data: {
        name: member.name,
        position: member.position,
        description: member.description,
        avatarUrl: member.avatarUrl,
        updateTime: db.serverDate()
      }
    })

    console.log('✅ 更新团队成员成功:', memberId)

    return {
      success: true,
      message: '更新成功'
    }
  } catch (err) {
    console.error('更新团队成员失败:', err)
    return {
      success: false,
      message: '更新失败',
      error: err.message
    }
  }
}

// 删除团队成员
async function deleteMember(memberId) {
  try {
    const result = await db.collection('team_members').doc(memberId).remove()

    console.log('✅ 删除团队成员成功:', memberId)

    return {
      success: true,
      message: '删除成功'
    }
  } catch (err) {
    console.error('删除团队成员失败:', err)
    return {
      success: false,
      message: '删除失败',
      error: err.message
    }
  }
}

