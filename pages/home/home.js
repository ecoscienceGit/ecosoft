// home.js
Page({
  data: {
    // Logo fileID
    logoFileID: 'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/logo.png',
    logoUrl: '', // Logo 临时 URL

    // 轮播图配置
    indicatorDots: true, // 是否显示面板指示点
    autoplay: true, // 是否自动切换
    interval: 3000, // 自动切换时间间隔（毫秒）
    duration: 500, // 滑动动画时长（毫秒）
    circular: true, // 是否采用衔接滑动

    // 轮播图图片数组（https URL，加载完成后填充）
    bannerImages: [],

    // 云存储 fileID 列表
    bannerFileIDs: [
      'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/展示图片/标题.png',
      'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/展示图片/图2.jpg',
      'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/展示图片/图3.png',
      'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/展示图片/图4.png'
    ],

    // 网格默认头像（云存储 fileID）
    gridIconFileID: 'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/default-avatar.png',

    // 网格模块数据（4*2 = 8个）
    // 注意：url 为空时点击无反应；配置了 url 才会跳转
    gridItems: [
      {
        id: 1,
        text: '申研升学',
        icon: '',
        iconFileID:
          'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/升学.png',
        // 进入“URL合集”页面：再从tab跳转到公众号文章
        url: '/pages/urlCollection/urlCollection'
      },
      {
        id: 2,
        text: '论文润色/辅导',
        icon: '',
        iconFileID:
          'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/论文.png',
        // 进入“论文润色/辅导”合集页
        url: '/pages/writingCollection/writingCollection'
      },
      { id: 3, text: '模块3', icon: '', url: '' },
      { id: 4, text: '模块4', icon: '', url: '' },
      { id: 5, text: '模块5', icon: '', url: '' },
      { id: 6, text: '模块6', icon: '', url: '' },
      { id: 7, text: '模块7', icon: '', url: '' },
      { id: 8, text: '模块8', icon: '', url: '' }
    ],

    // 商品模块（2*2 = 4个）
    // image 会在 loadProductImages() 里填充默认图的临时URL
    productItems: [
      {
        id: 1,
        title: 'python 入门课程',
        image: '',
        // 价格展示格式按你的要求：¥99.99
        price: '¥99.99',
        url: '/pages/productDetail/productDetail?id=1'
      },
      { id: 2, title: '模块2', image: '', price: '$88.888', url: '' }
    ],

    // 商城入口（暂时没有商城页面，先留空；后续补页面后填 /pages/mall/mall 等）
    mallUrl: ''
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('主页加载')
    // 加载Logo的临时URL
    this.loadLogoUrl()
    // 加载轮播图的临时URL
    this.loadBannerUrls()
    // 加载网格默认头像临时URL
    this.loadGridIcons()
    // 加载商品默认图片临时URL
    this.loadProductImages()
  },

  /**
   * 加载Logo临时URL
   */
  loadLogoUrl() {
    wx.cloud.getTempFileURL({
      fileList: [this.data.logoFileID],
      success: (res) => {
        console.log('✅ Logo URL获取成功:', res)
        if (res.fileList.length > 0 && res.fileList[0].status === 0) {
          this.setData({ logoUrl: res.fileList[0].tempFileURL })
          console.log('Logo临时URL:', res.fileList[0].tempFileURL)
        }
      },
      fail: (err) => {
        console.error('❌ 获取Logo URL失败:', err)
      }
    })
  },

  /**
   * 加载轮播图临时URL
   */
  loadBannerUrls() {
    wx.cloud.getTempFileURL({
      fileList: this.data.bannerFileIDs,
      success: (res) => {
        console.log('✅ 轮播图URL获取成功:', res)
        const urls = res.fileList
          .filter(x => x.status === 0)
          .map(x => x.tempFileURL)

        this.setData({ bannerImages: urls })
        console.log('轮播图临时URL:', urls)
      },
      fail: (err) => {
        console.error('❌ 获取轮播图URL失败:', err)
        wx.showToast({
          title: '加载轮播图失败',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 加载网格头像临时URL，并批量写入 gridItems
   */
  loadGridIcons() {
    const defaultIconFileID = this.data.gridIconFileID
    const specialFileIDs = (this.data.gridItems || [])
      .map(item => item && item.iconFileID)
      .filter(Boolean)

    wx.cloud.getTempFileURL({
      // 支持：单个模块自定义头像（iconFileID）；其它模块走默认头像
      fileList: [...new Set([defaultIconFileID, ...specialFileIDs])],
      success: (res) => {
        const fileList = res.fileList || []
        const urlByFileID = fileList.reduce((acc, x) => {
          if (x && x.fileID && x.status === 0) acc[x.fileID] = x.tempFileURL
          return acc
        }, {})

        const defaultUrl = urlByFileID[defaultIconFileID] || ''
        const updatedGridItems = (this.data.gridItems || []).map(item => ({
          ...item,
          icon: (item.iconFileID && urlByFileID[item.iconFileID]) || defaultUrl
        }))
        this.setData({ gridItems: updatedGridItems })
      },
      fail: (err) => {
        console.error('❌ 获取网格头像URL失败:', err)
      }
    })
  },

  /**
   * 网格项点击事件：有 url 才跳转；没有 url 则无反应
   */
  onGridItemTap(e) {
    const item = e.currentTarget.dataset.item
    if (!item || !item.url) return
    // 兼容：若是外链（如公众号文章），跳转到内置 webview 页面打开
    if (/^https?:\/\//i.test(item.url)) {
      wx.navigateTo({
        url: `/pages/webview/webview?url=${encodeURIComponent(item.url)}`
      })
      return
    }
    wx.navigateTo({ url: item.url })
  },

  /**
   * 加载商品默认图片临时URL，并批量写入 productItems
   */
  loadProductImages() {
    const product1CoverFileID =
      'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/python course.png'
    const defaultCoverFileID = this.data.gridIconFileID

    wx.cloud.getTempFileURL({
      fileList: [product1CoverFileID, defaultCoverFileID],
      success: (res) => {
        const fileList = res.fileList || []
        const urlByFileID = fileList.reduce((acc, x) => {
          if (x && x.fileID && x.status === 0) acc[x.fileID] = x.tempFileURL
          return acc
        }, {})

        const product1Url = urlByFileID[product1CoverFileID] || ''
        const defaultUrl = urlByFileID[defaultCoverFileID] || ''

        const updated = (this.data.productItems || []).map(item => {
          if (item.id === 1) return { ...item, image: product1Url || defaultUrl }
          return { ...item, image: defaultUrl }
        })

        this.setData({ productItems: updated })
      },
      fail: (err) => {
        console.error('❌ 获取商品默认图片URL失败:', err)
      }
    })
  },

  /**
   * 商品点击：有 url 才跳转；没有 url 则无反应
   */
  onProductTap(e) {
    const item = e.currentTarget.dataset.item
    if (!item || !item.url) return
    wx.navigateTo({ url: item.url })
  },

  /**
   * 进入商城：有 url 才跳转；没有 url 则无反应
   */
  onMallTap(e) {
    const url = e.currentTarget.dataset.url
    if (!url) return
    wx.navigateTo({ url })
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {
    
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 0
      })
    }
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {
    
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {
    
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {
    
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    
  }
})
