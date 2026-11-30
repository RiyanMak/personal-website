'use client'

import { useState } from 'react'

export default function CopyEmail({ email }: { email: string }) {
  const [label, setLabel] = useState('Copy')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email)
      setLabel('Copied')
    } catch {
      // Some browsers refuse the clipboard. Select the address so it can be copied by hand.
      const mail = document.getElementById('mail')
      if (mail) getSelection()?.selectAllChildren(mail)
      setLabel('Selected')
    }
    setTimeout(() => setLabel('Copy'), 1600)
  }

  return <button type="button" id="copy" onClick={copy}>{label}</button>
}
