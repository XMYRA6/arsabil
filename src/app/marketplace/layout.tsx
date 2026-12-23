import React from 'react'
import { YeniDil } from '@/components/apple/YeniDil'

export default function Layout({ children }: { children: React.ReactNode }) {
    return <YeniDil>{children}</YeniDil>
}
