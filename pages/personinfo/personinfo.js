// pages/personinfo/personinfo.js
const app = getApp()

Page({
  data: {
    userInfo: {
      avatarUrl: 'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/default-avatar.png',
      nickName: '',
      email: '',
      phone: ''
    }
  },

  onLoad() {
    console.log('完善个人信息页面加载')
    // 先尝试从云端加载用户信息，如果失败则使用本地缓存
    this.loadUserInfoFromCloud().then(success => {
      if (!success) {
        this.loadUserInfo()
      }
    })
  },

  onShow() {
    // 每次显示页面时重新加载用户信息
    this.loadUserInfo()
  },

  // 加载用户信息
  loadUserInfo() {
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo) {
      this.setData({
        userInfo: {
          avatarUrl: userInfo.avatarUrl || 'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/default-avatar.png',
          nickName: userInfo.nickName || '',
          email: userInfo.email || '',
          phone: userInfo.phone || ''
        }
      })
    }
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
    
    console.log('头像已更新')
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
  },

  // 输入邮箱
  onEmailInput(e) {
    const email = e.detail.value
    console.log('用户输入邮箱:', email)
    
    const userInfo = this.data.userInfo
    userInfo.email = email
    
    this.setData({
      userInfo: userInfo
    })
  },

  // 输入电话
  onPhoneInput(e) {
    const phone = e.detail.value
    console.log('用户输入电话:', phone)
    
    const userInfo = this.data.userInfo
    userInfo.phone = phone
    
    this.setData({
      userInfo: userInfo
    })
  },

  // 保存用户信息
  async saveUserInfo() {
    const userInfo = this.data.userInfo
    
    // 验证邮箱格式（如果填写了邮箱）
    if (userInfo.email && !this.validateEmail(userInfo.email)) {
      wx.showToast({
        title: '邮箱格式不正确',
        icon: 'none',
        duration: 2000
      })
      return
    }

    // 验证电话格式（如果填写了电话）
    if (userInfo.phone && !this.validatePhone(userInfo.phone)) {
      wx.showToast({
        title: '电话格式不正确',
        icon: 'none',
        duration: 2000
      })
      return
    }
    
    console.log('保存用户信息:', userInfo)
    
    // 1. 保存到本地存储
    wx.setStorageSync('userInfo', userInfo)
    app.globalData.userInfo = userInfo
    
    // 2. 保存到云数据库
    try {
      const db = wx.cloud.database()
      const openid = app.globalData.openid || wx.getStorageSync('openid')
      
      if (!openid) {
        console.warn('⚠️ 未获取到 openID，仅保存到本地')
        wx.showToast({
          title: '保存成功（仅本地）',
          icon: 'success',
          duration: 2000
        })
        setTimeout(() => {
          wx.navigateBack()
        }, 1000)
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
      
      wx.showToast({
        title: '保存成功！',
        icon: 'success',
        duration: 2000
      })
    } catch (err) {
      console.error('❌ 保存到云数据库失败:', err)
      wx.showToast({
        title: '保存成功（仅本地）',
        icon: 'success',
        duration: 2000
      })
    }

    // 延迟后返回上一页
    setTimeout(() => {
      wx.navigateBack()
    }, 1000)
  },

  // 验证邮箱格式
  validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  },

  // 验证电话格式
  validatePhone(phone) {
    const phoneRegex = /^1[3-9]\d{9}$/
    return phoneRegex.test(phone)
  },

  // 清除用户信息
  clearUserInfo() {
    wx.showModal({
      title: '确认清除',
      content: '确定要清除所有用户信息吗？',
      success: (res) => {
        if (res.confirm) {
          // 清除本地存储
          wx.removeStorageSync('userInfo')
          app.globalData.userInfo = null
          
          // 重置页面数据
          this.setData({
            userInfo: {
              avatarUrl: 'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/default-avatar.png',
              nickName: '',
              email: '',
              phone: ''
            }
          })
          
          wx.showToast({
            title: '已清除',
            icon: 'success',
            duration: 2000
          })
        }
      }
    })
  },

  // 从云数据库加载用户信息
  async loadUserInfoFromCloud() {
    try {
      const db = wx.cloud.database()
      const openid = app.globalData.openid || wx.getStorageSync('openid')
      
      if (!openid) {
        console.warn('⚠️ 未获取到 openID，无法从云端加载')
        return false
      }
      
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

