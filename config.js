window.APP_CONFIG = {
  firebase: {
    apiKey: "AIzaSyC_tcrv8usYsXbeCL6qvcLVcDxKrXEUUVE",
    authDomain: "rehla-g7.firebaseapp.com",
    projectId: "rehla-g7",
    appId: "1:322769440893:web:8b6f20d563022c1020e114"
  },
  // بصمة إيميل الأدمن (مش الإيميل نفسه) عشان محدش يعرفه
  adminHash: "478d7e0517e6ff40ca7cc8083504200e0db46584a49aacff62d96bf028d9ac2b",
  // الأسعار بالجنيه: الوحدة – أي 3 وحدات – الترم كله
  prices: { unit: 99, three: 249, all: 299 },
  promoText: "",
  // لينك الدفع من تطبيق InstaPay (بيفتح التطبيق والعميل يكتب المبلغ بس)
  instapayLink: "https://ipn.eg/S/mahmoudelhabashii/instapay/1ZHX4s",
  // لينك الواتساب (لينك اليوزرنيم أو لينك واتساب بيزنس) — من غير رقم
  whatsappLink: "https://wa.me/qr/OK4HLGJQXJWQG1",
  // فيديو كل محطة (mp4 أو يوتيوب)
  videos: {
    u1l1:"https://d2ol7oe51mr4n9.cloudfront.net/user_3MvQqui6lt4105mbRqb8kqwqGmc/b2489b6c-007e-4e0e-911e-c8847b797e53.mp4",
    u1l2:"https://d2ol7oe51mr4n9.cloudfront.net/user_3MvQqui6lt4105mbRqb8kqwqGmc/c85d2a4f-b89a-490a-9ead-be100f1b5ded.mp4",
    u1l3:"https://d2ol7oe51mr4n9.cloudfront.net/user_3MvQqui6lt4105mbRqb8kqwqGmc/cb97815e-68b2-4ac9-a627-4a15badfffee.mp4",
    u1rev:"https://d2ol7oe51mr4n9.cloudfront.net/user_3MvQqui6lt4105mbRqb8kqwqGmc/eaf6e342-409d-4db0-bccf-28335b564c7d.mp4",
    old:"https://d2ol7oe51mr4n9.cloudfront.net/user_3MvQqui6lt4105mbRqb8kqwqGmc/6a134527-abc4-497d-83b5-f58697962c25.mp4",
    mid:"https://d2ol7oe51mr4n9.cloudfront.net/user_3MvQqui6lt4105mbRqb8kqwqGmc/6cd919fe-4b1d-4b93-bbb5-6be666ed011f.mp4",
    new:"https://d2ol7oe51mr4n9.cloudfront.net/user_3MvQqui6lt4105mbRqb8kqwqGmc/b0591037-61a8-4d15-a024-50c0ec007747.mp4",
    rev:"https://d2ol7oe51mr4n9.cloudfront.net/user_3MvQqui6lt4105mbRqb8kqwqGmc/208c7d52-036e-4ebd-bc4c-d2992e2546bf.mp4",
    rain:"https://d2ol7oe51mr4n9.cloudfront.net/user_3MvQqui6lt4105mbRqb8kqwqGmc/b4a07556-05f1-46a6-b48f-8df9d9df2e39.mp4",
    med:"https://d2ol7oe51mr4n9.cloudfront.net/user_3MvQqui6lt4105mbRqb8kqwqGmc/3733a0e7-c4db-4ae0-98aa-fb78341abaa7.mp4",
    u3l2:"https://d2ol7oe51mr4n9.cloudfront.net/user_3MvQqui6lt4105mbRqb8kqwqGmc/7785b4ff-07f8-412e-8474-367020f58440.mp4",
    u3l3:"https://d2ol7oe51mr4n9.cloudfront.net/user_3MvQqui6lt4105mbRqb8kqwqGmc/a1c1eeb4-923b-48e6-953c-a6b4812362f1.mp4",
    u3rev:"https://d2ol7oe51mr4n9.cloudfront.net/user_3MvQqui6lt4105mbRqb8kqwqGmc/18ee5415-b692-4884-ac17-46ff27d5e3aa.mp4",
    u4l1:"", u4l2:"", u4rev:""
  },
  // سيرفر الدفع (Paymob). payLive: true = الدفع أونلاين شغال لكل الناس (لو false زرار الدفع بيختفي وInstaPay بس)
  payApi: "https://rehla-pay.rehla-edu.workers.dev/intent",
  payLive: true,
  maxDevices: 2,
  defaultUntil: "2027-02-15"
};
