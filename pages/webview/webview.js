Page({
  data: {
    url: ''
  },

  onLoad(options) {
    const url = options.url ? decodeURIComponent(options.url) : ''
    if (!url) {
      wx.showToast({ title: '缺少链接', icon: 'none' })
      return
    }
    this.setData({ url })
  }
})



