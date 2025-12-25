// user.js
const app = getApp()

// 超级管理员 OpenID（用于离线判断）
const SUPER_ADMIN = 'oJ9gV7XLsYKhyR6n8KGBEGEXHH2w'

Page({
  data: {
    userInfo: {
      avatarUrl: 'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/default-avatar.png',
      nickName: '',
      email: '',
      phone: ''
    },
    showPrivacy: false, // 是否显示隐私协议弹窗
    privacyContractName: '', // 隐私协议名称
    isAdmin: false, // 是否为管理员
    isSuperAdmin: false // 是否为超级管理员
  },

  onLoad() {
    console.log('========== 用户页面加载 ==========')
    
    // 检查是否支持头像昵称填写能力
    const canIUseNicknameComp = wx.canIUse('input.type.nickname')
    this.setData({
      canIUseNicknameComp: canIUseNicknameComp
    })
    console.log('是否支持头像昵称填写能力:', canIUseNicknameComp)
    
    // 未登录时直接显示完善信息页面
    this.setData({
      showNicknameInput: true
    })
    
    // 检查隐私协议授权状态
    this.checkPrivacySetting()
    
    // 先尝试从云端加载用户信息，如果失败则使用本地缓存
    this.loadUserInfoFromCloud().then(success => {
      if (!success) {
        this.checkLoginStatus()
      }
    })
    
    // 检查管理员权限
    this.checkAdminPermission()
    
    console.log('========== 页面加载完成 ==========')
  },

  // 检查隐私协议授权状态
  checkPrivacySetting() {
    console.log('开始检查隐私协议状态')
    
    // 检查是否支持 getPrivacySetting
    if (typeof wx.getPrivacySetting !== 'function') {
      console.warn('⚠️ 当前环境不支持 wx.getPrivacySetting')
      // 不支持的话，直接跳过，不显示隐私弹窗
      this.setData({
        showPrivacy: false
      })
      return
    }
    
    wx.getPrivacySetting({
      success: res => {
        console.log('✅ 隐私协议状态:', res)
        console.log('需要授权:', res.needAuthorization)
        console.log('协议名称:', res.privacyContractName)
        
        if (res.needAuthorization) {
          // 需要弹出隐私协议
          console.log('需要弹出隐私协议弹窗')
          this.setData({
            showPrivacy: true,
            privacyContractName: res.privacyContractName || '《隐私保护指引》'
          })
        } else {
          console.log('✅ 用户已同意隐私协议，可以直接使用授权功能')
          this.setData({
            showPrivacy: false
          })
        }
      },
      fail: err => {
        console.error('❌ 获取隐私设置失败:', err)
        // 失败的话，不显示隐私弹窗
        this.setData({
          showPrivacy: false
        })
      }
    })
  },

  // 用户同意隐私协议
  handleAgreePrivacyAuthorization() {
    console.log('用户同意隐私协议')
    this.setData({
      showPrivacy: false
    })
    wx.showToast({
      title: '已同意隐私协议',
      icon: 'success',
      duration: 2000
    })
  },

  // 用户拒绝隐私协议
  handleDisagreePrivacyAuthorization() {
    console.log('用户拒绝隐私协议')
    this.setData({
      showPrivacy: false
    })
    wx.showToast({
      title: '需要同意隐私协议才能使用授权功能',
      icon: 'none',
      duration: 3000
    })
  },

  onShow() {
    // 设置 tabBar 选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 1
      })
    }
    
    // 每次显示页面时检查登录状态
    this.checkLoginStatus()
    
    // 检查管理员权限（可能在其他页面获取了 openID）
    this.checkAdminPermission()
    
    // 如果还没有 openID，等待一会儿再检查
    if (!app.globalData.openid && !wx.getStorageSync('openid')) {
      console.log('⏳ 等待 openID 获取...')
      setTimeout(() => {
        this.checkAdminPermission()
      }, 1000)
    }
  },

  // 检查登录状态
  checkLoginStatus() {
    const userInfo = wx.getStorageSync('userInfo')
    
    console.log('检查登录状态:', { userInfo })
    
    if (userInfo) {
      // 检查用户信息是否完整
      console.log('当前保存的用户信息:', {
        nickName: userInfo.nickName,
        avatarUrl: userInfo.avatarUrl,
        hasAvatar: !!userInfo.avatarUrl,
        hasNickName: !!userInfo.nickName
      })
      
      this.setData({
        userInfo: {
          avatarUrl: userInfo.avatarUrl || 'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/default-avatar.png',
          nickName: userInfo.nickName || '',
          email: userInfo.email || '',
          phone: userInfo.phone || ''
        }
      })
      console.log('已登录，显示用户信息')
    } else {
      // 未登录，显示默认状态
      console.log('未登录，显示默认状态')
      this.setData({
        userInfo: {
          avatarUrl: 'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/default-avatar.png',
          nickName: '',
          email: '',
          phone: ''
        }
      })
    }
  },

  // 头像加载错误处理
  onAvatarError(e) {
    console.error('头像加载失败:', e.detail)
    wx.showToast({
      title: '头像加载失败',
      icon: 'none'
    })
  },

  // 选择头像
  onChooseAvatar(e) {
    const { avatarUrl } = e.detail
    console.log('用户选择头像:', avatarUrl)
    
    const userInfo = this.data.userInfo
    userInfo.avatarUrl = avatarUrl
    
    this.setData({
      userInfo: userInfo
    })
    
    // 自动保存用户信息
    this.autoSaveUserInfo(userInfo)
    
    console.log('头像已更新并自动保存')
  },

  // 输入昵称
  onNicknameInput(e) {
    const nickName = e.detail.value
    console.log('用户输入昵称:', nickName)
    
    const userInfo = this.data.userInfo
    userInfo.nickName = nickName
    
    this.setData({
      userInfo: userInfo
    })
    
    // 自动保存用户信息（使用防抖，避免频繁保存）
    if (this.nicknameSaveTimer) {
      clearTimeout(this.nicknameSaveTimer)
    }
    this.nicknameSaveTimer = setTimeout(() => {
      this.autoSaveUserInfo(userInfo)
      console.log('昵称已更新并自动保存')
    }, 500) // 500ms 防抖
  },

  // 跳转到完善个人信息页面
  navigateToPersonInfo() {
    wx.navigateTo({
      url: '/pages/personinfo/personinfo',
      success: () => {
        console.log('跳转到完善个人信息页面成功')
      },
      fail: (err) => {
        console.error('跳转失败:', err)
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 跳转到团队成员页面
  navigateToTeam() {
    wx.navigateTo({
      url: '/pages/team/team',
      success: () => {
        console.log('跳转到团队成员页面成功')
      },
      fail: (err) => {
        console.error('跳转失败:', err)
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 跳转到人员管理页面（仅管理员）
  navigateToAdminPanel() {
    if (!this.data.isAdmin) {
      wx.showToast({
        title: '无权限访问',
        icon: 'none'
      })
      return
    }

    wx.navigateTo({
      url: '/pages/admin/export',
      success: () => {
        console.log('跳转到人员管理页面成功')
      },
      fail: (err) => {
        console.error('跳转失败:', err)
        wx.showToast({
          title: '跳转失败',
          icon: 'none'
        })
      }
    })
  },

  // 检查管理员权限（从云端动态获取）
  async checkAdminPermission() {
    const openid = app.globalData.openid || wx.getStorageSync('openid')
    
    if (!openid) {
      console.log('⏳ 尚未获取 openID')
      this.setData({ 
        isAdmin: false,
        isSuperAdmin: false
      })
      return
    }
    
    // 先检查是否为超级管理员
    if (openid === SUPER_ADMIN) {
      console.log('✅ 当前用户是超级管理员:', openid)
      this.setData({ 
        isAdmin: true,
        isSuperAdmin: true
      })
      return
    }
    
    try {
      // 从云数据库查询管理员状态
      const db = wx.cloud.database()
      const result = await db.collection('admins').where({
        openid: openid,
        status: 'active'
      }).get()
      
      if (result.data.length > 0) {
        console.log('✅ 当前用户是管理员:', openid)
        this.setData({ 
          isAdmin: true,
          isSuperAdmin: false
        })
      } else {
        console.log('当前用户不是管理员:', openid)
        this.setData({ 
          isAdmin: false,
          isSuperAdmin: false
        })
      }
    } catch (err) {
      console.error('❌ 检查管理员权限失败:', err)
      // 如果查询失败，降级使用超级管理员判断
      const isSuperAdmin = openid === SUPER_ADMIN
      this.setData({ 
        isAdmin: isSuperAdmin,
        isSuperAdmin: isSuperAdmin
      })
    }
  },

  // 自动保存用户信息（不显示提示）
  async autoSaveUserInfo(userInfo) {
    if (!userInfo) {
      userInfo = this.data.userInfo
    }
    
    // 如果头像和昵称都为空，不保存
    if (!userInfo.avatarUrl && !userInfo.nickName) {
      return
    }
    
    console.log('自动保存用户信息:', userInfo)
    
    // 1. 保存到本地存储
    wx.setStorageSync('userInfo', userInfo)
    app.globalData.userInfo = userInfo
    
    // 2. 保存到云数据库
    try {
      const db = wx.cloud.database()
      const openid = app.globalData.openid || wx.getStorageSync('openid')
      
      if (!openid) {
        console.warn('⚠️ 未获取到 openID，无法保存到云端')
        return
      }
      
      // 使用 openid 作为唯一标识，如果存在则更新，不存在则创建
      const result = await db.collection('users').where({
        _openid: openid
      }).get()
      
      const userData = {
        nickName: userInfo.nickName || '',
        avatarUrl: userInfo.avatarUrl || '',
        email: userInfo.email || '',
        phone: userInfo.phone || '',
        updateTime: db.serverDate()
      }
      
      if (result.data.length > 0) {
        // 更新已有记录
        await db.collection('users').doc(result.data[0]._id).update({
          data: userData
        })
        console.log('✅ 用户信息已更新到云数据库')
      } else {
        // 创建新记录
        await db.collection('users').add({
          data: {
            ...userData,
            createTime: db.serverDate()
          }
        })
        console.log('✅ 用户信息已保存到云数据库')
      }
    } catch (err) {
      console.error('❌ 保存到云数据库失败:', err)
      // 即使云端保存失败，本地存储已成功，不影响用户体验
    }
  },

  // 从云数据库加载用户信息
  async loadUserInfoFromCloud() {
    try {
      const db = wx.cloud.database()
      const openid = app.globalData.openid || wx.getStorageSync('openid')
      
      if (!openid) {
        console.warn('⚠️ 未获取到 openID，无法从云端加载')
        // 等待 openID 获取后再检查权限
        setTimeout(() => {
          this.checkAdminPermission()
        }, 1500)
        return false
      }
      
      // 检查管理员权限（可能在获取 openID 后立即可用）
      this.checkAdminPermission()
      
      const result = await db.collection('users').where({
        _openid: openid
      }).get()
      
      if (result.data.length > 0) {
        const cloudUserInfo = result.data[0]
        const userInfo = {
          nickName: cloudUserInfo.nickName || '',
          avatarUrl: cloudUserInfo.avatarUrl || 'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/default-avatar.png',
          email: cloudUserInfo.email || '',
          phone: cloudUserInfo.phone || ''
        }
        
        // 更新本地存储
        wx.setStorageSync('userInfo', userInfo)
        app.globalData.userInfo = userInfo
        
        this.setData({ userInfo })
        console.log('✅ 从云端加载用户信息成功')
        return true
      } else {
        console.log('云端暂无用户信息')
        return false
      }
    } catch (err) {
      console.error('❌ 从云端加载用户信息失败:', err)
      return false
    }
  }
})

