// 로그인 성공 뒤 페이지 전체를 새로 읽지 않고 홈으로 이동합니다.
export function goToHome() {
  navigateTo("/home");
}

// 계정 화면 사이를 이동할 때 로그인 상태를 유지합니다.
export function navigateTo(path: "/home" | "/home/settings" | "/home/balances" | "/home/signals") {
  if (window.location.pathname !== path) {
    window.history.pushState(null, "", path);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}
