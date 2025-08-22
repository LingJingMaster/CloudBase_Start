/// <reference path="./types/index.d.ts" />

interface IUserInfo {
  avatarUrl: string;
  nickName: string;
  openid: string;
  _id: string;
}

interface IAppOption {
  globalData: {
    userInfo?: IUserInfo | null,
    openid: string,
  }
  userInfoReadyCallback?: WechatMiniprogram.GetUserInfoSuccessCallback,
  checkLoginStatus?: () => void,
  getOpenId?: () => Promise<string | null>,
}