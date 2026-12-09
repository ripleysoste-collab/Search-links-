export type TestChannelId = 'telegram' | 'whatsapp' | 'instagram';

export function TelegramLogoIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="16" cy="16" r="16" fill="#2AABEE" />
      <path
        d="M22.85 9.65L20.38 21.82C20.19 22.65 19.7 22.85 19.01 22.46L15.23 19.67L13.41 21.42C13.21 21.62 13.04 21.79 12.65 21.79L12.92 17.94L19.93 11.61C20.23 11.34 19.86 11.19 19.46 11.46L10.8 16.91L7.07 15.74C6.26 15.49 6.24 14.93 7.24 14.54L21.81 8.92C22.49 8.67 23.08 9.08 22.85 9.65Z"
        fill="white"
      />
    </svg>
  );
}

export function WhatsAppLogoIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="16" cy="16" r="16" fill="#25D366" />
      <path
        d="M16.02 7.5C11.36 7.5 7.58 11.27 7.58 15.92C7.58 17.48 8.01 18.99 8.81 20.31L7.5 24.5L11.81 23.22C13.08 23.94 14.53 24.33 16.02 24.33C20.68 24.33 24.46 20.56 24.46 15.92C24.46 11.27 20.68 7.5 16.02 7.5Z"
        stroke="white"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M13.2 12.6C13.02 12.22 12.82 12.21 12.64 12.2C12.48 12.19 12.28 12.19 12.09 12.19C11.89 12.19 11.58 12.26 11.32 12.54C11.06 12.82 10.33 13.5 10.33 14.87C10.33 16.24 11.34 17.56 11.48 17.75C11.62 17.94 13.43 20.84 16.29 21.95C18.67 22.87 19.16 22.69 19.67 22.64C20.18 22.59 21.32 21.97 21.55 21.33C21.78 20.69 21.78 20.14 21.71 20.02C21.64 19.9 21.45 19.83 21.17 19.69C20.89 19.55 19.51 18.88 19.26 18.79C19.01 18.7 18.83 18.65 18.65 18.93C18.47 19.21 17.95 19.83 17.79 20.01C17.63 20.19 17.47 20.21 17.19 20.07C16.91 19.93 16.01 19.64 14.95 18.7C14.12 17.97 13.56 17.07 13.4 16.79C13.24 16.51 13.38 16.36 13.52 16.22C13.65 16.09 13.81 15.89 13.95 15.73C14.09 15.57 14.14 15.45 14.23 15.27C14.32 15.09 14.27 14.93 14.2 14.79C14.13 14.65 13.59 13.29 13.2 12.6Z"
        fill="white"
      />
    </svg>
  );
}

export function InstagramLogoIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-[28%] overflow-hidden bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] shrink-0 ${className}`}
    >
      <svg viewBox="0 0 32 32" fill="none" className="w-full h-full">
        <rect
          x="7.5"
          y="7.5"
          width="17"
          height="17"
          rx="5"
          stroke="white"
          strokeWidth="2"
        />
        <circle cx="16" cy="16" r="4" stroke="white" strokeWidth="2" />
        <circle cx="21" cy="11" r="1.25" fill="white" />
      </svg>
    </span>
  );
}

export function ChannelLogoIcon({
  channel,
  className = 'w-7 h-7',
}: {
  channel: TestChannelId;
  className?: string;
}) {
  if (channel === 'telegram') {
    return <TelegramLogoIcon className={className} />;
  }
  if (channel === 'whatsapp') {
    return <WhatsAppLogoIcon className={className} />;
  }
  return <InstagramLogoIcon className={className} />;
}
