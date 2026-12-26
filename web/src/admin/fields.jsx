// 관리자 입력칸: 테두리를 크래파스로 그려 주는 껍데기 (글자는 그대로 선명해요)
export function AInput({ className = '', style, ...props }) {
  const { maxWidth, width, ...rest } = style || {};
  return <span className={`cw ${className}`.trim()} style={{ maxWidth, width }}><input {...props} style={rest} /></span>;
}

export function ASelect({ className = '', style, children, ...props }) {
  const { maxWidth, width, ...rest } = style || {};
  return <span className={`cw sel ${className}`.trim()} style={{ maxWidth, width }}><select {...props} style={rest}>{children}</select></span>;
}

export function ATextarea({ className = '', style, ...props }) {
  const { maxWidth, width, ...rest } = style || {};
  return <span className={`cw ${className}`.trim()} style={{ maxWidth, width }}><textarea {...props} style={rest} /></span>;
}

// 표 안의 작은 상품 사진 (테두리만 크래파스)
export function Thumb({ src }) {
  return <span className="thumbw">{src ? <img className="thumb" src={src} alt="" /> : <span className="thumb" />}</span>;
}
