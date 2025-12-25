// app.js
App({
  onLaunch() {
    // 初始化云开发环境
    if (wx.cloud) {
      wx.cloud.init({
        env: 'eco-sci-2goxe9p4cb622d17', // 云开发环境ID
        traceUser: true
      })
      console.log('✅ 云开发环境初始化成功')
      
      // 获取用户 openID
      this.getOpenId()
    } else {
      console.warn('⚠️ 请使用 2.2.3 或以上的基础库以使用云能力')
    }

    // 展示本地存储能力
    const logs = wx.getStorageSync('logs') || []
    logs.unshift(Date.now())
    wx.setStorageSync('logs', logs)

    // 检查登录状态
    this.checkLoginStatus()
  },

  // 获取用户 openID
  async getOpenId() {
    try {
      // 先检查本地是否已有 openID
      let openid = wx.getStorageSync('openid')
      
      if (!openid) {
        console.log('本地无 openID，调用云函数获取...')
        // 调用云函数获取 openID
        const res = await wx.cloud.callFunction({
          name: 'getOpenId'
        })
        
        if (res.result && res.result.success) {
          openid = res.result.openid
          // 保存到本地
          wx.setStorageSync('openid', openid)
          this.globalData.openid = openid
          console.log('✅ 获取 openID 成功:', openid)
          
          // 触发页面刷新（如果当前在用户页面）
          this.notifyPageRefresh()
        } else {
          console.error('❌ 云函数返回异常:', res)
        }
      } else {
        this.globalData.openid = openid
        console.log('✅ 从本地读取 openID:', openid)
      }
      
      return openid
    } catch (err) {
      console.error('❌ 获取 openID 失败:', err)
      wx.showToast({
        title: '获取用户标识失败',
        icon: 'none',
        duration: 2000
      })
      return null
    }
  },

  // 通知页面刷新
  notifyPageRefresh() {
    try {
      const pages = getCurrentPages()
      if (pages.length > 0) {
        const currentPage = pages[pages.length - 1]
        // 如果当前页面是用户页面，触发权限检查
        if (currentPage.route === 'pages/user/user' && currentPage.checkAdminPermission) {
          console.log('✅ 触发用户页面权限刷新')
          currentPage.checkAdminPermission()
        }
      }
    } catch (err) {
      console.log('页面刷新通知失败:', err)
    }
  },

  // 检查登录状态
  checkLoginStatus() {
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo) {
      this.globalData.userInfo = userInfo
    }
  },

  globalData: {
    userInfo: null,
    openid: null  // 用户的唯一标识
  }
})
