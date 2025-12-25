// 商品详情页
Page({
  data: {
    // 与首页一致的 Logo
    logoFileID:
      'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/logo.png',
    logoUrl: '',

    coverUrl: '',

    product: {
      id: '',
      title: '',
      price: '',
      desc: ''
    }
  },

  onLoad(options) {
    const id = String(options.id || '')
    if (!id) {
      wx.showToast({ title: '缺少商品参数', icon: 'none' })
      return
    }

    const product = this.getProductById(id)
    if (!product) {
      wx.showToast({ title: '商品不存在', icon: 'none' })
      return
    }

    this.setData({ product })
    this.loadAssets(product)
  },

  getProductById(id) {
    // 先按当前已有商品做静态配置；后续可改成从数据库/接口获取
    const map = {
      '1': {
        id: '1',
        title: 'python 入门课程',
        price: '¥99.99',
        // 没有内容时默认暂无
        desc: '',
        coverFileID:
          'cloud://eco-sci-2goxe9p4cb622d17.6563-eco-sci-2goxe9p4cb622d17-1392540774/python course.png',
        // 支付金额：单位分
        amountFen: 9999
      }
    }
    return map[id] || null
  },

  loadAssets(product) {
    const fileList = [this.data.logoFileID]
    if (product && product.coverFileID) fileList.push(product.coverFileID)

    wx.cloud.getTempFileURL({
      fileList,
      success: (res) => {
        const list = res.fileList || []
        const urlById = list.reduce((acc, x) => {
          if (x && x.fileID && x.status === 0) acc[x.fileID] = x.tempFileURL
          return acc
        }, {})

        this.setData({
          logoUrl: urlById[this.data.logoFileID] || '',
          coverUrl: (product && product.coverFileID && urlById[product.coverFileID]) || ''
        })
      },
      fail: (err) => {
        console.error('❌ 获取详情页素材URL失败:', err)
      }
    })
  },

  async onPayTap() {
    const p = this.data.product
    if (!p || !p.id) return

    // 若云函数/商户未配置，这里会失败并给出提示
    wx.showLoading({ title: '发起支付中...' })
    try {
      const resp = await wx.cloud.callFunction({
        name: 'payment',
        data: {
          productId: p.id,
          title: p.title,
          amountFen: p.amountFen
        }
      })

      const result = (resp && resp.result) || {}
      if (result.success === false) {
        wx.hideLoading()
        wx.showModal({
          title: '支付未配置',
          content: result.message || '请先配置云函数 payment 的支付能力（商户号等）。',
          showCancel: false
        })
        return
      }

      const pay = result.payment || result
      wx.hideLoading()

      await new Promise((resolve, reject) => {
        wx.requestPayment({
          ...pay,
          success: resolve,
          fail: reject
        })
      })

      wx.showToast({ title: '支付成功', icon: 'success' })
    } catch (err) {
      wx.hideLoading()
      console.error('❌ 支付失败:', err)
      wx.showModal({
        title: '支付失败',
        content:
          (err && err.errMsg) ||
          '支付未完成。若你尚未配置商户支付/云函数payment，请先完成配置。',
        showCancel: false
      })
    }
  }
})

// pages/productDetail/productDetail.js
Page({

  /**
   * 页面的初始数据
   */
  data: {

  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {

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