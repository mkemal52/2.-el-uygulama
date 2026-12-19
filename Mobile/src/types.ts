export type RootStackParamList = {
  MainTabs: undefined;
  ListingDetail: { ilanId: number };
  Chat: {
    otherUserId: number;
    otherUserName: string;
    otherUserPhotoUrl?: string | null;
    ilanId?: number | null;
  };
  Profile: undefined;
  Favorites: undefined;
  Orders: undefined;
  Offers: { initialTab?: 'teklifler' | 'eslesmeler' } | undefined;
  Notifications: undefined;
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  Vitrin: undefined;
  IlanVer: undefined;
  Mesaj: undefined;
};
