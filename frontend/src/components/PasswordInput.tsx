import { useState } from "react";
import type { ChangeEvent } from "react";

interface Props {
  id: string;
  name: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  autoComplete?: string;
}

export default function PasswordInput({ id, name, value, onChange, autoComplete }: Props) {
  const [show, setShow] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 pr-16 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 px-3.5 text-sm font-semibold text-brand"
      >
        {show ? "Hide" : "Show"}
      </button>
    </div>
  );
}