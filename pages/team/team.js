// pages/team/team.js
const app = getApp()

Page({
  data: {
    teamMembers: [],
    loading: true,
    isAdmin: false,
    editMode: false,
    showEditDialog: false,
    currentMember: null,
    editForm: {
      id: '',
      name: '',
      position: '',
      description: '',
      avatarUrl: ''
    }
  },

  onLoad() {
    this.checkAdminPermission()
    this.loadTeamMembers()
  },

  onShow() {
    // 设置 tabBar 选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 2
      })
    }
    
    // 每次显示时刷新数据
    this.loadTeamMembers()
  },

  // 检查管理员权限
  async checkAdminPermission() {
    try {
      const openid = app.globalData.openid || wx.getStorageSync('openid')
      if (!openid) {
        console.log('未获取到 openid，等待获取...')
        // 等待一下再重试
        setTimeout(() => {
          this.checkAdminPermission()
        }, 1000)
        return
      }

      const result = await wx.cloud.callFunction({
        name: 'teamManager',
        data: {
          action: 'checkAdmin'
        }
      })

      if (result.result && result.result.isAdmin) {
        this.setData({ isAdmin: true })
        console.log('✅ 当前用户是管理员')
      } else {
        this.setData({ isAdmin: false })
        console.log('当前用户不是管理员')
      }
    } catch (err) {
      console.error('检查管理员权限失败:', err)
    }
  },

  // 加载团队成员
  async loadTeamMembers() {
    this.setData({ loading: true })

    try {
      const result = await wx.cloud.callFunction({
        name: 'teamManager',
        data: {
          action: 'getMembers'
        }
      })

      if (result.result && result.result.success) {
        this.setData({
          teamMembers: result.result.data || []
        })
        console.log('✅ 加载团队成员成功:', result.result.data)
      } else {
        console.error('加载团队成员失败:', result.result)
        wx.showToast({
          title: '加载失败',
          icon: 'none'
        })
      }
    } catch (err) {
      console.error('加载团队成员失败:', err)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 切换编辑模式
  toggleEditMode() {
    if (!this.data.isAdmin) {
      wx.showToast({
        title: '仅管理员可编辑',
        icon: 'none'
      })
      return
    }
    this.setData({
      editMode: !this.data.editMode
    })
  },

  // 显示添加成员对话框
  showAddMemberDialog() {
    if (!this.data.isAdmin) {
      return
    }
    this.setData({
      showEditDialog: true,
      currentMember: null,
      editForm: {
        id: '',
        name: '',
        position: '',
        description: '',
        avatarUrl: 'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/default-avatar.png'
      }
    })
  },

  // 显示编辑成员对话框
  showEditMemberDialog(e) {
    if (!this.data.isAdmin) {
      return
    }
    const member = e.currentTarget.dataset.member
    this.setData({
      showEditDialog: true,
      currentMember: member,
      editForm: {
        id: member._id,
        name: member.name,
        position: member.position,
        description: member.description,
        avatarUrl: member.avatarUrl
      }
    })
  },

  // 关闭编辑对话框
  closeEditDialog() {
    this.setData({
      showEditDialog: false,
      currentMember: null
    })
  },

  // 输入框变化
  onInputChange(e) {
    const field = e.currentTarget.dataset.field
    this.setData({
      [`editForm.${field}`]: e.detail.value
    })
  },

  // 选择图片
  async chooseAvatar() {
    try {
      const res = await wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sizeType: ['compressed'],
        sourceType: ['album', 'camera']
      })

      if (res.tempFiles && res.tempFiles.length > 0) {
        const tempFilePath = res.tempFiles[0].tempFilePath
        
        wx.showLoading({
          title: '上传中...',
          mask: true
        })

        // 上传到云存储
        const uploadResult = await this.uploadToCloud(tempFilePath)
        
        wx.hideLoading()

        if (uploadResult.success) {
          this.setData({
            'editForm.avatarUrl': uploadResult.fileID
          })
          wx.showToast({
            title: '上传成功',
            icon: 'success'
          })
        } else {
          wx.showToast({
            title: '上传失败',
            icon: 'none'
          })
        }
      }
    } catch (err) {
      console.error('选择图片失败:', err)
      wx.hideLoading()
    }
  },

  // 上传图片到云存储
  async uploadToCloud(filePath) {
    try {
      const timestamp = Date.now()
      const random = Math.floor(Math.random() * 10000)
      const cloudPath = `team-avatars/${timestamp}_${random}.jpg`

      const result = await wx.cloud.uploadFile({
        cloudPath: cloudPath,
        filePath: filePath
      })

      if (result.fileID) {
        console.log('✅ 图片上传成功:', result.fileID)
        return {
          success: true,
          fileID: result.fileID
        }
      } else {
        return {
          success: false
        }
      }
    } catch (err) {
      console.error('上传图片失败:', err)
      return {
        success: false,
        error: err
      }
    }
  },

  // 保存成员
  async saveMember() {
    const { id, name, position, description, avatarUrl } = this.data.editForm

    // 验证必填字段
    if (!name || !position) {
      wx.showToast({
        title: '请填写姓名和职位',
        icon: 'none'
      })
      return
    }

    wx.showLoading({
      title: '保存中...',
      mask: true
    })

    try {
      const action = id ? 'updateMember' : 'addMember'
      const data = {
        action: action,
        member: {
          name: name.trim(),
          position: position.trim(),
          description: description.trim(),
          avatarUrl: avatarUrl
        }
      }

      if (id) {
        data.memberId = id
      }

      const result = await wx.cloud.callFunction({
        name: 'teamManager',
        data: data
      })

      wx.hideLoading()

      if (result.result && result.result.success) {
        wx.showToast({
          title: '保存成功',
          icon: 'success'
        })
        this.closeEditDialog()
        this.loadTeamMembers()
      } else {
        wx.showToast({
          title: result.result.message || '保存失败',
          icon: 'none'
        })
      }
    } catch (err) {
      wx.hideLoading()
      console.error('保存成员失败:', err)
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      })
    }
  },

  // 删除成员
  deleteMember(e) {
    if (!this.data.isAdmin) {
      return
    }

    const member = e.currentTarget.dataset.member

    wx.showModal({
      title: '确认删除',
      content: `确定要删除 ${member.name} 吗？`,
      confirmColor: '#ff4444',
      success: async (res) => {
        if (res.confirm) {
          await this.performDelete(member._id)
        }
      }
    })
  },

  // 执行删除
  async performDelete(memberId) {
    wx.showLoading({
      title: '删除中...',
      mask: true
    })

    try {
      const result = await wx.cloud.callFunction({
        name: 'teamManager',
        data: {
          action: 'deleteMember',
          memberId: memberId
        }
      })

      wx.hideLoading()

      if (result.result && result.result.success) {
        wx.showToast({
          title: '删除成功',
          icon: 'success'
        })
        this.loadTeamMembers()
      } else {
        wx.showToast({
          title: result.result.message || '删除失败',
          icon: 'none'
        })
      }
    } catch (err) {
      wx.hideLoading()
      console.error('删除成员失败:', err)
      wx.showToast({
        title: '删除失败',
        icon: 'none'
      })
    }
  },

  // 预览头像
  previewAvatar(e) {
    const url = e.currentTarget.dataset.url
    if (!url || url.includes('default-avatar')) {
      return
    }
    wx.previewImage({
      urls: [url],
      current: url
    })
  },

  // 阻止事件冒泡（空方法）
  doNothing() {
    // 防止点击对话框时关闭
  }
})

