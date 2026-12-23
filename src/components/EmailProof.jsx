export default function EmailProof({ value, onChange }) {
  return (
    <>
      <p>
        새 메일에서 <strong>Confirm email address</strong> 또는{" "}
        <strong>Log In</strong> 글자를 클릭하지 말고 마우스 오른쪽 버튼으로 누른
        뒤 <strong>링크 주소 복사</strong>를 선택하세요. 휴대폰에서는 글자를
        길게 누르세요.
      </p>
      <label>
        인증 링크 또는 인증번호
        <input
          type="password"
          required
          autoComplete="off"
          placeholder="여기에 복사한 링크 붙여넣기"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
      <small>
        본인에게 온 최신 메일만 사용하세요. 링크와 번호는 다른 사람에게 보내지
        마세요.
      </small>
    </>
  );
}
