const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

/**
 * 支付云函数：
 * - 入参：amountFen（分）, title, productId
 * - 出参：payment（可直接用于 wx.requestPayment 的参数对象）
 *
 * 说明：
 * - 该能力依赖你已在云开发控制台配置【云开发支付/商户信息】。
 * - 若未配置，会返回 success:false 以及提示信息。
 */
exports.main = async (event, context) => {
  try {
    const amountFen = Number(event.amountFen)
    const title = String(event.title || '商品支付')
    const productId = String(event.productId || '')

    if (!Number.isFinite(amountFen) || amountFen <= 0) {
      return { success: false, message: '支付金额不合法' }
    }

    const wxContext = cloud.getWXContext()
    const outTradeNo = `P${productId || '0'}_${Date.now()}_${Math.floor(Math.random() * 100000)}`

    if (!cloud.cloudPay || typeof cloud.cloudPay.unifiedOrder !== 'function') {
      return {
        success: false,
        message:
          '当前云函数SDK不支持 cloudPay 或未开启云开发支付。请在云开发控制台开通支付并确保 wx-server-sdk 版本支持。'
      }
    }

    // 云开发支付：统一下单
    const res = await cloud.cloudPay.unifiedOrder({
      body: title,
      outTradeNo,
      // 分
      totalFee: amountFen,
      // 回调云函数（可选；没有回调也可下单成功）
      // functionName: 'payCallback',
      // 当前云环境
      envId: wxContext.ENV
    })

    // 期望返回结构中包含 payment，可直接用于 wx.requestPayment
    return {
      success: true,
      outTradeNo,
      payment: res.payment || res
    }
  } catch (err) {
    console.error('payment 云函数错误：', err)
    return {
      success: false,
      message:
        '支付发起失败：请确认已配置云开发支付/商户信息，并检查云函数日志获取具体原因。',
      error: err && err.message ? err.message : String(err)
    }
  }
}



