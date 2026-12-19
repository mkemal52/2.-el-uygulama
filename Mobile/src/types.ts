export type RootStackParamList = {
  MainTabs: undefined;
  ListingDetail: { ilanId: number };
  Chat: { otherUserId: number; otherUserName: string; ilanId?: number | null };
  Orders: undefined;
  Offers: { initialTab?: 'teklifler' | 'eslesmeler' } | undefined;
  Notifications: undefined;
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  Vitrin: undefined;
  Favori: undefined;
  IlanVer: undefined;
  Mesaj: undefined;
  Profil: undefined;
};
