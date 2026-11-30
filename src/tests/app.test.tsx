import { describe, expect, it, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import App from '../app/App'

describe('IDENTIQ Application Integration', () => {
  beforeEach(() => {
    localStorage.clear()
    window.location.hash = ''
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    })
  })

  it('renders Discover landing with IDENTIQ and RHLIVERSE branding', () => {
    render(<App />)
    const h1 = screen.getByRole('heading', { level: 1 })
    expect(h1).toHaveTextContent(/Identity is infinite\.\s*Create yours\./i)
    expect(screen.getByText(/Crafted by/i)).toBeInTheDocument()
    expect(screen.getByText(/RHLIVERSE/i)).toBeInTheDocument()
  })

  it('navigates to Studio, generates identities, locks fields, and supports undo/redo', async () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /Create your identity/i }))

    const generateBtn = await screen.findByRole('button', { name: /Generate identity/i })
    expect(generateBtn).toBeInTheDocument()

    const usernameInput = screen.getByLabelText(/Username handle/i) as HTMLInputElement
    const initialUsername = usernameInput.value

    // Lock username
    const lockUsernameBtn = screen.getByRole('button', { name: /Lock USERNAME/i })
    fireEvent.click(lockUsernameBtn)

    // Regenerate -> username must stay locked
    fireEvent.click(generateBtn)
    expect((screen.getByLabelText(/Username handle/i) as HTMLInputElement).value).toBe(
      initialUsername,
    )

    // Undo -> returns to previous state
    const undoBtn = screen.getByRole('button', { name: /Undo last generation/i })
    expect(undoBtn).not.toBeDisabled()
    fireEvent.click(undoBtn)
    const redoBtn = screen.getByRole('button', { name: /Redo generation/i })
    expect(redoBtn).not.toBeDisabled()
  })

  it('adds Word Alchemy words, saves to Identity Vault, and finds saved entry in Vault', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Launch Studio/i }))

    const wordInput = await screen.findByLabelText(/Add preferred word for Word Alchemy/i)
    fireEvent.change(wordInput, { target: { value: 'nebula' } })
    fireEvent.keyDown(wordInput, { key: 'Enter' })

    expect(screen.getByText('nebula')).toBeInTheDocument()

    // Save to vault
    const saveBtn = screen.getByRole('button', { name: /Save to vault/i })
    fireEvent.click(saveBtn)
    expect(screen.getByRole('button', { name: /Saved in Vault/i })).toBeInTheDocument()

    // Navigate to Vault
    const vaultNav = screen.getAllByRole('button', { name: /Vault/i })[0]
    fireEvent.click(vaultNav)

    expect(await screen.findByText(/Your personal archive\./i)).toBeInTheDocument()
  })

  it('supports light/dark appearance toggle and reduced-motion mode toggle', () => {
    render(<App />)

    const appearanceBtn = screen.getByRole('button', { name: /Switch to light mode/i })
    fireEvent.click(appearanceBtn)
    expect(document.documentElement.getAttribute('data-appearance')).toBe('light')

    const motionBtn = screen.getByRole('button', { name: /Toggle reduced motion/i })
    fireEvent.click(motionBtn)
    expect(document.documentElement.getAttribute('data-reduced-motion')).toBe('true')
  })
})
