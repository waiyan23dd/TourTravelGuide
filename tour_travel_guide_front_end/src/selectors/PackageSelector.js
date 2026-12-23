// Package State
export const selectPackageState = (state) => state.package;

// All Packages
export const selectPackages = (state) =>
    state.package.packages;

// Selected Package
export const selectSelectedPackage = (state) =>
    state.package.selectedPackage;

// Pagination
export const selectPackageCount = (state) =>
    state.package.count;

export const selectPackageNext = (state) =>
    state.package.next;

export const selectPackagePrevious = (state) =>
    state.package.previous;

// Loading
export const selectPackageLoading = (state) =>
    state.package.loading;

export const selectPackageDetailLoading = (state) =>
    state.package.detailLoading;

// Errors
export const selectPackageError = (state) =>
    state.package.error;

export const selectPackageDetailError = (state) =>
    state.package.detailError;