Page({
  data: {
    activeIndex: -1,
    // 论文润色/辅导：URL合集
    tabs: [
      {
        name: '科研论文辅导，EI/SCI/SSCI无忧发表！专业一对一辅导，只有我们！',
        url: 'https://mp.weixin.qq.com/s/x_YpJpfx7ca8UcXlhMmHDg'
      }
    ]
  },

  onRowTap(e) {
    const index = Number(e.currentTarget.dataset.index)
    if (!Number.isFinite(index)) return

    const tab = (this.data.tabs || [])[index]
    if (!tab || !tab.url) return

    this.setData({ activeIndex: index })
    wx.navigateTo({
      url: `/pages/webview/webview?url=${encodeURIComponent(tab.url)}`
    })
  }
})


