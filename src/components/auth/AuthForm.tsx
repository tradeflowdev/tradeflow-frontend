import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Check } from "lucide-react";
import { getAuthFieldError } from "../../lib/authValidation";
import type { AuthField } from "../../lib/authValidation";
import { ApiError, identityApi } from "../../lib/identityApi";
import { goToHome } from "../../lib/navigation";
import { useAuth } from "./AuthProvider";
import type { DialogState } from "../ui/PreviewDialog";

type Props = {
  signup: boolean; initialUsername?: string;
  onChange: (dialog: DialogState) => void; onSuccess: () => void;
  onPendingChange: (pending: boolean) => void;
};

// 기존 필드 검증을 유지하고 가입·로그인을 실제 Identity API에 전달합니다.
export default function AuthForm({ signup, initialUsername = "", onChange, onSuccess, onPendingChange }: Props) {
  const formId = useId();
  const auth = useAuth();
  const [values, setValues] = useState({ username: initialUsername, nickname: "", password: "" });
  const [errors, setErrors] = useState<Partial<Record<AuthField, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<AuthField, boolean>>>({});
  const [message, setMessage] = useState("");
  const [registered, setRegistered] = useState(false);
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);

  const change = (field: AuthField, value: string) => {
    setValues(previous => ({ ...previous, [field]: value })); setMessage("");
    if (touched[field]) setErrors(previous => ({ ...previous, [field]: getAuthFieldError(field, value) }));
  };
  const blur = (field: AuthField) => {
    setTouched(previous => ({ ...previous, [field]: true }));
    setErrors(previous => ({ ...previous, [field]: getAuthFieldError(field, values[field]) }));
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const fields: AuthField[] = signup ? ["username", "nickname", "password"] : ["username", "password"];
    const next = Object.fromEntries(fields.map(field => [field, getAuthFieldError(field, values[field])])) as Partial<Record<AuthField, string>>;
    setErrors(next); setTouched(Object.fromEntries(fields.map(field => [field, true]))); setMessage("");
    const invalid = fields.find(field => next[field]);
    if (invalid) { (form.elements.namedItem(invalid) as HTMLInputElement).focus(); return; }
    submitting.current = true; setPending(true); onPendingChange(true);
    try {
      if (signup) {
        const user = await identityApi.signup(values);
        setValues({ username: user.username, nickname: "", password: "" });
        setRegistered(true);
      } else {
        await auth.login({ username: values.username, password: values.password });
        setValues(previous => ({ ...previous, password: "" }));
        onSuccess(); goToHome();
      }
    } catch (error) {
      const text = error instanceof ApiError ? error.message : "요청을 처리하지 못했습니다. 다시 시도해주세요.";
      if (signup && error instanceof ApiError && error.status === 409) {
        const field: AuthField = text.includes("닉네임") ? "nickname" : "username";
        setErrors(previous => ({ ...previous, [field]: text }));
        (form.elements.namedItem(field) as HTMLInputElement).focus();
      } else setMessage(text);
    } finally {
      submitting.current = false; setPending(false); onPendingChange(false);
    }
  }

  return (
    <div className="auth-preview">
      <p className="dialog-description">{signup ? "TradeFlow에서 전략부터 자산까지 한눈에 관리하세요." : "TradeFlow와 함께 거래의 흐름을 이어가세요."}</p>
      {registered ? <>
        <p className="auth-feedback" role="status"><Check size={16} />회원가입이 완료되었습니다. 로그인해주세요.</p>
        <button className="button button--primary" onClick={() => onChange({ kind: "login", username: values.username })}>로그인하기 <ArrowRight size={15} /></button>
      </> : <>
        <form onSubmit={submit} noValidate aria-busy={pending}>
          {(["username", ...(signup ? ["nickname"] : []), "password"] as AuthField[]).map(field => (
            <div className="auth-field" key={field}>
              <label htmlFor={`${formId}-${field}`}>{field === "username" ? "아이디" : field === "nickname" ? "닉네임" : "비밀번호"}</label>
              <input id={`${formId}-${field}`} name={field} type={field === "password" ? "password" : "text"}
                autoComplete={field === "password" ? signup ? "new-password" : "current-password" : field === "username" ? "username" : "nickname"}
                autoCapitalize="none" spellCheck={false} required disabled={pending}
                value={values[field]} onChange={event => change(field, event.target.value)} onBlur={() => blur(field)}
                aria-invalid={Boolean(errors[field])} aria-describedby={errors[field] ? `${formId}-${field}-error` : undefined}
                placeholder={field === "username" ? "아이디를 입력해주세요" : field === "password" ? "비밀번호를 입력해주세요" : "화면에 표시할 이름"} />
              {errors[field] && <p id={`${formId}-${field}-error`} className="auth-field-error" role="alert">{errors[field]}</p>}
            </div>
          ))}
          {message && <p className="auth-request-error" role="alert">{message}</p>}
          <button className="button button--primary" type="submit" disabled={pending}>{pending ? "처리 중…" : signup ? "회원가입" : "로그인"}<ArrowRight size={15} /></button>
        </form>
        <p className="auth-switch">{signup ? "이미 계정이 있으신가요?" : "아직 TradeFlow가 처음이신가요?"}<button disabled={pending} onClick={() => onChange({ kind: signup ? "login" : "signup" })}>{signup ? "로그인" : "회원가입"}</button></p>
      </>}
    </div>
  );
}
