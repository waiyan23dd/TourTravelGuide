export const selectUser = (state) => state.user.user;

export const selectUserLoading = (state) => state.user.loading;

export const selectUserError = (state) => state.user.error;

export const selectUserSuccess = (state) => state.user.success;

export const selectIsLoggedIn = (state) => {
  return Boolean(state.user.user);
};
export const selectProfile = (state) => state.user.profile;
export const selectProfileLoading = (state) => state.user.profileLoading;
export const selectProfileSaving = (state) => state.user.profileSaving;
export const selectProfileError = (state) => state.user.profileError;
