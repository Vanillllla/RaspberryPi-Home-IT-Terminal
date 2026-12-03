import type { ElementProps } from '@terminal/element'
import './style.css'

export default function ChatGPTLauncher({ language }: ElementProps) {
  const label = language === 'ru' ? 'Открыть чаты' : 'Open chats'
  return (
    <a
      className="rpit-chatgpt-launcher"
      href="https://chatgpt.com/"
      target="_blank"
      rel="noopener noreferrer"
      aria-label={language === 'ru' ? 'Открыть ChatGPT в новой вкладке' : 'Open ChatGPT in a new tab'}
    >
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 11.5a8 8 0 0 1-8 8 9 9 0 0 1-3.5-.7L4 20l1.2-4.5A8 8 0 1 1 20 11.5Z" />
        <path d="M8.5 10h7M8.5 13h5" />
      </svg>
      <span>{label}</span>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M13 5h6v6M19 5l-9 9M19 13v6H5V5h6" />
      </svg>
    </a>
  )
}
