// pages/admin/export.js
const app = getApp()

Page({
  data: {
    users: [],
    loading: false,
    totalUsers: 0,
    isAdmin: false,
    isSuperAdmin: false,
    checkingAuth: true,
    
    // 管理员相关
    showAdminManage: false,
    admins: [],
    showAddAdmin: false
  },

  onLoad() {
    this.checkAdminAuth()
  },

  // 检查管理员权限
  async checkAdminAuth() {
    this.setData({ checkingAuth: true })
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'exportUsers'
      })
      
      if (result.result.isAdmin) {
        // 是管理员，加载用户数据
        this.setData({ 
          isAdmin: true,
          isSuperAdmin: result.result.isSuperAdmin || false,
          checkingAuth: false 
        })
        this.loadUsers()
      } else {
        // 不是管理员，显示无权限提示
        this.setData({ 
          isAdmin: false,
          checkingAuth: false 
        })
        wx.showModal({
          title: '无权限访问',
          content: '此页面仅限管理员访问',
          showCancel: false,
          confirmText: '返回',
          success: () => {
            wx.navigateBack({
              fail: () => {
                wx.switchTab({
                  url: '/pages/user/user'
                })
              }
            })
          }
        })
      }
    } catch (err) {
      console.error('权限验证失败:', err)
      this.setData({ checkingAuth: false })
      wx.showToast({
        title: '权限验证失败',
        icon: 'none'
      })
    }
  },

  // 加载用户列表
  async loadUsers() {
    this.setData({ loading: true })
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'exportUsers'
      })
      
      if (result.result.success && result.result.isAdmin) {
        this.setData({
          users: result.result.data,
          totalUsers: result.result.totalUsers,
          csvContent: result.result.csvContent
        })
        
        wx.showToast({
          title: `加载了 ${result.result.totalUsers} 个用户`,
          icon: 'success'
        })
      } else {
        wx.showToast({
          title: result.result.message || '加载失败',
          icon: 'none'
        })
      }
    } catch (err) {
      console.error('加载用户失败:', err)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 一键导出CSV
  async exportToCSV() {
    if (!this.data.csvContent) {
      wx.showToast({
        title: '暂无数据',
        icon: 'none'
      })
      return
    }
    
    wx.showLoading({
      title: '正在生成文件...',
      mask: true
    })
    
    try {
      // 方案1: 先尝试生成文件并分享（推荐）
      const result = await this.generateAndShareFile()
      
      if (!result.success) {
        // 方案2: 如果失败，降级到复制剪贴板
        wx.hideLoading()
        this.showCopyOption()
      }
    } catch (err) {
      console.error('导出失败:', err)
      wx.hideLoading()
      this.showCopyOption()
    }
  },

  // 生成文件并分享
  async generateAndShareFile() {
    try {
      const fs = wx.getFileSystemManager()
      const date = new Date()
      const dateStr = `${date.getFullYear()}${(date.getMonth()+1).toString().padStart(2,'0')}${date.getDate().toString().padStart(2,'0')}_${date.getHours().toString().padStart(2,'0')}${date.getMinutes().toString().padStart(2,'0')}`
      const fileName = `用户数据_${dateStr}.csv`
      
      // 生成临时文件路径
      const tempFilePath = `${wx.env.USER_DATA_PATH}/${fileName}`
      
      // 添加 BOM 头，解决 Excel 中文乱码
      const BOM = '\uFEFF'
      const csvWithBOM = BOM + this.data.csvContent
      
      // 写入文件
      fs.writeFileSync(tempFilePath, csvWithBOM, 'utf8')
      console.log('✅ 文件已生成:', tempFilePath)
      
      wx.hideLoading()
      
      // 尝试分享文件
      return await this.shareFileToWechat(tempFilePath, fileName)
    } catch (err) {
      console.error('❌ 生成文件失败:', err)
      return { success: false, error: err }
    }
  },

  // 分享文件到微信
  shareFileToWechat(filePath, fileName) {
    return new Promise((resolve) => {
      // 检查API是否可用
      if (typeof wx.shareFileMessage !== 'function') {
        console.log('⚠️ 当前环境不支持 wx.shareFileMessage')
        resolve({ success: false })
        return
      }

      // 显示操作提示
      wx.showModal({
        title: '文件已生成',
        content: `文件名：${fileName}\n\n点击确定后，选择"文件传输助手"即可发送到电脑`,
        confirmText: '立即分享',
        cancelText: '复制内容',
        success: (res) => {
          if (res.confirm) {
            // 用户选择分享
            wx.shareFileMessage({
              filePath: filePath,
              fileName: fileName,
              success: () => {
                console.log('✅ 文件分享成功')
                wx.showToast({
                  title: '分享成功',
                  icon: 'success'
                })
                resolve({ success: true })
              },
              fail: (err) => {
                console.error('❌ 分享失败:', err)
                wx.showToast({
                  title: '分享失败，请选择复制内容',
                  icon: 'none',
                  duration: 2000
                })
                // 分享失败，显示复制选项
                setTimeout(() => {
                  this.showCopyOption()
                }, 2000)
                resolve({ success: false })
              }
            })
          } else if (res.cancel) {
            // 用户选择复制内容
            this.copyCSVToClipboard()
            resolve({ success: true })
          }
        },
        fail: () => {
          resolve({ success: false })
        }
      })
    })
  },

  // 显示复制选项（备用方案）
  showCopyOption() {
    wx.showModal({
      title: '导出CSV',
      content: `已导出 ${this.data.totalUsers} 个用户\n\n当前环境不支持直接分享文件\n\n是否复制CSV内容到剪贴板？`,
      confirmText: '复制内容',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.copyCSVToClipboard()
        }
      }
    })
  },

  // 复制CSV到剪贴板
  copyCSVToClipboard() {
    wx.setClipboardData({
      data: this.data.csvContent,
      success: () => {
        wx.showModal({
          title: '✅ 已复制',
          content: `CSV内容已复制到剪贴板\n\n使用方法：\n1. 打开备忘录/记事本\n2. 粘贴内容\n3. 保存为 .csv 文件\n4. 通过微信发送给文件传输助手\n5. 电脑端用 Excel 打开`,
          showCancel: false,
          confirmText: '知道了'
        })
        console.log('✅ CSV内容已复制')
      },
      fail: (err) => {
        console.error('❌ 复制失败:', err)
        wx.showToast({
          title: '复制失败',
          icon: 'none'
        })
      }
    })
  },

  // 显示CSV详情
  showCSVDetails() {
    const lines = this.data.csvContent.split('\n')
    const preview = lines.slice(0, 5).join('\n')
    
    wx.showModal({
      title: '数据预览',
      content: `总用户数：${this.data.totalUsers}\n\n前5行预览：\n${preview}\n\n...`,
      confirmText: '复制全部',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.copyCSVToClipboard()
        }
      }
    })
    
    // 同时在控制台输出完整内容
    console.log('========== CSV完整内容 START ==========')
    console.log(this.data.csvContent)
    console.log('========== CSV完整内容 END ==========')
  },

  // 复制单个用户的openID
  copyOpenId(e) {
    const openid = e.currentTarget.dataset.openid
    wx.setClipboardData({
      data: openid,
      success: () => {
        wx.showToast({
          title: '已复制 OpenID',
          icon: 'success'
        })
      }
    })
  },

  // 刷新数据
  refresh() {
    if (!this.data.isAdmin) {
      return
    }
    this.loadUsers()
  },

  // 显示管理员管理界面
  showAdminManagement() {
    if (!this.data.isSuperAdmin) {
      wx.showToast({
        title: '仅超级管理员可用',
        icon: 'none'
      })
      return
    }
    
    this.loadAdmins()
  },

  // 加载管理员列表
  async loadAdmins() {
    wx.showLoading({ title: '加载中...' })
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'exportUsers',
        data: {
          action: 'getAdmins'
        }
      })
      
      wx.hideLoading()
      
      if (result.result.success) {
        this.setData({
          admins: result.result.admins,
          showAdminManage: true
        })
      } else {
        wx.showToast({
          title: result.result.message || '加载失败',
          icon: 'none'
        })
      }
    } catch (err) {
      wx.hideLoading()
      console.error('加载管理员列表失败:', err)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    }
  },

  // 关闭管理员管理
  closeAdminManage() {
    this.setData({
      showAdminManage: false,
      showAddAdmin: false
    })
  },

  // 显示添加管理员
  showAddAdminDialog() {
    this.setData({
      showAddAdmin: true
    })
  },

  // 关闭添加管理员
  closeAddAdmin() {
    this.setData({
      showAddAdmin: false
    })
  },

  // 选择用户作为管理员
  selectUserAsAdmin(e) {
    const openid = e.currentTarget.dataset.openid
    const nickName = e.currentTarget.dataset.nickname
    
    wx.showModal({
      title: '任命管理员',
      content: `确定要将 "${nickName}" 设为管理员吗？`,
      success: (res) => {
        if (res.confirm) {
          this.addAdminByOpenId(openid)
        }
      }
    })
  },

  // 添加管理员
  async addAdminByOpenId(openid) {
    wx.showLoading({ title: '添加中...' })
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'exportUsers',
        data: {
          action: 'addAdmin',
          openid: openid
        }
      })
      
      wx.hideLoading()
      
      if (result.result.success) {
        wx.showToast({
          title: '添加成功',
          icon: 'success'
        })
        // 刷新管理员列表
        this.loadAdmins()
        // 关闭添加对话框
        this.closeAddAdmin()
      } else {
        wx.showToast({
          title: result.result.message || '添加失败',
          icon: 'none',
          duration: 2000
        })
      }
    } catch (err) {
      wx.hideLoading()
      console.error('添加管理员失败:', err)
      wx.showToast({
        title: '添加失败',
        icon: 'none'
      })
    }
  },

  // 删除管理员
  removeAdmin(e) {
    const adminId = e.currentTarget.dataset.id
    const openid = e.currentTarget.dataset.openid
    
    if (adminId === 'super_admin') {
      wx.showToast({
        title: '不能删除超级管理员',
        icon: 'none'
      })
      return
    }
    
    wx.showModal({
      title: '删除管理员',
      content: `确定要删除该管理员吗？\nOpenID: ${openid}`,
      confirmText: '删除',
      confirmColor: '#ff4444',
      success: (res) => {
        if (res.confirm) {
          this.removeAdminById(adminId)
        }
      }
    })
  },

  // 删除管理员
  async removeAdminById(adminId) {
    wx.showLoading({ title: '删除中...' })
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'exportUsers',
        data: {
          action: 'removeAdmin',
          adminId: adminId
        }
      })
      
      wx.hideLoading()
      
      if (result.result.success) {
        wx.showToast({
          title: '删除成功',
          icon: 'success'
        })
        // 刷新管理员列表
        this.loadAdmins()
      } else {
        wx.showToast({
          title: result.result.message || '删除失败',
          icon: 'none',
          duration: 2000
        })
      }
    } catch (err) {
      wx.hideLoading()
      console.error('删除管理员失败:', err)
      wx.showToast({
        title: '删除失败',
        icon: 'none'
      })
    }
  }
})

