Page({
  data: {
    activeIndex: 0,
    // 每个tab对应一个公众号帖子链接
    tabs: [
      {
        name: '思益清源全程助学服务',
        url: 'https://mp.weixin.qq.com/s/pqQGu0w5MGe6lE0E9tfNfg'
      },
      {
        name: '清源助学：专属海外学子的学业加速器！',
        url: 'https://mp.weixin.qq.com/s/5ljKfXvCg2JIGCgtSRSvRA'
      }
    ]
  },

  onTabTap(e) {
    const index = Number(e.currentTarget.dataset.index)
    if (!Number.isFinite(index)) return

    const tab = (this.data.tabs || [])[index]
    if (!tab || !tab.url) return

    this.setData({ activeIndex: index })

    // 统一用 webview 打开（与首页逻辑一致）
    wx.navigateTo({
      url: `/pages/webview/webview?url=${encodeURIComponent(tab.url)}`
    })
  }
})


