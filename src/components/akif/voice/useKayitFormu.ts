'use client'

// Kaydetme onayı formunun durumu — masaüstü ve telefon kartları ortak kullanır.
import { useState } from 'react'
import type { PendingAction, PendingActionOverrides } from './useRealtimeVoice'

// prepareScenarioSave.ts'deki ProjectRef/ScenarioDisplay ile aynı şekil —
// hook'ta confirmCard `unknown` (server payload'ı doğrulanmadan geçiyor), burada
// yalnız render amaçlı yerel bir görünüm tipi olarak yeniden beyan edilir.
type ProjectRef = { existingId: string } | { newName: string | null }

export interface ScenarioDisplay {
  arsaPayiPct: number
  sahibineDaire: number | null
  sahibineTL: number | null
  toplamMaliyet: number
  satisFiyati: number
}

interface ConfirmCard {
  projectRef: ProjectRef
  scenarioName: string
  display: ScenarioDisplay
}

export interface AkifActionConfirmCardProps {
  pending: PendingAction
  onConfirm: (overrides: PendingActionOverrides) => void
  onCancel: () => void
  onUndo: () => void
}

export function useKayitFormu(pending: PendingAction, onConfirm: (overrides: PendingActionOverrides) => void) {
  const confirmCard = pending.confirmCard as ConfirmCard | undefined
  const candidates = pending.candidates ?? []
  const hasCandidates = pending.phase === 'proposal' && candidates.length > 0
  const needsNewProjectName =
    pending.phase === 'proposal' &&
    !hasCandidates &&
    !!confirmCard &&
    'newName' in confirmCard.projectRef

  const [scenarioName, setScenarioName] = useState(confirmCard?.scenarioName ?? '')
  const [projectName, setProjectName] = useState(() =>
    confirmCard && 'newName' in confirmCard.projectRef ? confirmCard.projectRef.newName ?? '' : '',
  )
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null)

  const canSubmit = hasCandidates
    ? !!selectedCandidateId
    : !needsNewProjectName || projectName.trim() !== ''

  const handleConfirm = () => {
    if (!canSubmit) return
    const overrides: PendingActionOverrides = {
      scenarioName: scenarioName.trim() || (confirmCard?.scenarioName ?? ''),
    }
    if (hasCandidates && selectedCandidateId) {
      overrides.projectId = selectedCandidateId
    } else if (needsNewProjectName) {
      overrides.projectName = projectName.trim()
    }
    onConfirm(overrides)
  }

  return {
    confirmCard,
    candidates,
    hasCandidates,
    needsNewProjectName,
    scenarioName,
    setScenarioName,
    projectName,
    setProjectName,
    selectedCandidateId,
    setSelectedCandidateId,
    canSubmit,
    handleConfirm,
  }
}
