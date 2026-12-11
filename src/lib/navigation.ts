// 로그인 성공 뒤 페이지 전체를 새로 읽지 않고 홈으로 이동합니다.
export function goToHome() {
  if (window.location.pathname !== "/home") {
    window.history.pushState(null, "", "/home");
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}
