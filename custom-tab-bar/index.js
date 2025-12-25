Component({
  data: {
    selected: 0,
    color: "#999999",
    selectedColor: "#667eea",
    list: [
      {
        pagePath: "/pages/home/home",
        text: "首页"
      },
      {
        pagePath: "/pages/user/user",
        text: "用户"
      },
      {
        pagePath: "/pages/team/team",
        text: "团队"
      }
    ]
  },
  
  methods: {
    switchTab(e) {
      const data = e.currentTarget.dataset
      const url = data.path
      wx.switchTab({ url })
    }
  }
})

