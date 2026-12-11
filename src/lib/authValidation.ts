export type AuthField = "username" | "nickname" | "password";

// Identity의 입력 규칙에 맞춰 필드별로 사용자가 고칠 수 있는 이유를 반환합니다.
// 비밀번호와 닉네임의 길이는 Python과 같이 유니코드 코드 포인트 단위로 셉니다.
export function getAuthFieldError(
  field: AuthField,
  value: string,
): string | undefined {
  const length = Array.from(value).length;

  if (field === "username") {
    if (!value) return "아이디를 입력해주세요.";
    if (length < 4) return "아이디는 4자 이상 입력해주세요.";
    if (length > 20) return "아이디는 20자 이하로 입력해주세요.";
    if (!/^[A-Za-z0-9_]+$/.test(value)) {
      return "아이디는 영문·숫자와 밑줄(_)만 입력할 수 있습니다.";
    }
    return;
  }

  if (field === "password") {
    if (!value) return "비밀번호를 입력해주세요.";
    if (length < 8) return "비밀번호는 8자 이상 입력해주세요.";
    if (length > 20) return "비밀번호는 20자 이하로 입력해주세요.";
    return;
  }

  if (!value.trim()) return "닉네임을 입력해주세요.";
  if (length < 2) return "닉네임은 2자 이상 입력해주세요.";
  if (length > 20) return "닉네임은 20자 이하로 입력해주세요.";
}
