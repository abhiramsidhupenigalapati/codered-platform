import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, Code2, ArrowLeft, FileArchive, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { uploadRepository, analyzeProject } from '../services/api'

type Stage = 'idle' | 'uploading' | 'analyzing' | 'done' | 'error'

export default function UploadPage() {
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  const [projectName, setProjectName] = useState('')
  const [stage, setStage] = useState<Stage>('idle')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = (f: File) => {
    if (!f.name.endsWith('.zip')) { setError('Only .zip files are accepted.'); return }
    setFile(f)
    setError('')
    if (!projectName) setProjectName(f.name.replace('.zip', ''))
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }, [])

  const submit = async () => {
    if (!file) return
    setStage('uploading')
    setError('')
    try {
      const proj = await uploadRepository(file, projectName || file.name, setProgress)
      setStage('analyzing')
      await analyzeProject(proj.id)
      setStage('done')
      setTimeout(() => navigate(`/explorer/${proj.id}`), 1200)
    } catch (e: unknown) {
      setStage('error')
      setError((e as { response?: { data?: { detail?: string } }; message?: string }).response?.data?.detail || (e as Error).message || 'Upload failed')
    }
  }

  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-white/5 px-8 py-4 flex items-center gap-4">
        <button onClick={() => navigate('/')} className="p-2 rounded-lg hover:bg-card text-textSecondary hover:text-textMain transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
            <Code2 size={15} className="text-white" />
          </div>
          <span className="font-bold tracking-tight">CODERED<span className="text-primary">'26</span></span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-8 py-16">
        <h1 className="text-3xl font-bold mb-2">Upload Repository</h1>
        <p className="text-textSecondary mb-10">Package your source code as a ZIP and let the analyzer do the rest.</p>

        {/* Project name */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-textSecondary mb-2">Project Name</label>
          <input
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="My Awesome Project"
            className="w-full px-4 py-3 rounded-xl border border-white/10 bg-card text-textMain placeholder-textSecondary/50 focus:outline-none focus:border-primary/50 transition-colors"
            disabled={stage !== 'idle'}
          />
        </div>

        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => !file && inputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-2xl p-16 text-center transition-all cursor-pointer
            ${dragging ? 'border-primary bg-primary/10' : 'border-white/10 bg-card hover:border-primary/40'}
            ${file ? 'cursor-default' : ''}
          `}
        >
          <input ref={inputRef} type="file" accept=".zip" className="hidden" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />

          {file ? (
            <div className="flex flex-col items-center gap-3">
              <FileArchive size={40} className="text-primary" />
              <div className="font-semibold">{file.name}</div>
              <div className="text-sm text-textSecondary">{(file.size / 1024 / 1024).toFixed(2)} MB</div>
              {stage === 'idle' && (
                <button onClick={(e) => { e.stopPropagation(); setFile(null); setProjectName('') }} className="text-xs text-danger hover:underline mt-1">Remove</button>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <Upload size={40} className="text-textSecondary" />
              <div className="font-semibold">Drop your ZIP here</div>
              <div className="text-sm text-textSecondary">or click to browse</div>
              <div className="text-xs text-textSecondary/50 mt-2">Maximum 50 MB · Python repositories</div>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 text-danger text-sm">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {/* Progress / status */}
        {stage !== 'idle' && stage !== 'error' && (
          <div className="mt-6 p-4 rounded-xl border border-white/10 bg-card">
            {stage === 'uploading' && (
              <>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-textSecondary">Uploading…</span>
                  <span className="text-primary">{progress}%</span>
                </div>
                <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all" style={{ width: `${progress}%` }} />
                </div>
              </>
            )}
            {stage === 'analyzing' && (
              <div className="flex items-center gap-3 text-sm text-textSecondary">
                <Loader2 size={16} className="animate-spin text-primary" />
                Analyzing codebase with Python AST…
              </div>
            )}
            {stage === 'done' && (
              <div className="flex items-center gap-3 text-sm text-success">
                <CheckCircle2 size={16} />
                Analysis complete! Redirecting to explorer…
              </div>
            )}
          </div>
        )}

        <button
          onClick={submit}
          disabled={!file || stage !== 'idle'}
          className="mt-6 w-full py-4 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-semibold text-lg disabled:opacity-40 hover:opacity-90 transition-opacity"
        >
          {stage === 'idle' ? 'Upload & Analyze' : 'Processing…'}
        </button>

        <p className="mt-6 text-xs text-textSecondary/50 text-center">
          Your code is never executed. The analyzer reads source files only.
          Virtual environments, build artifacts and binary files are ignored.
        </p>
      </main>
    </div>
  )
}
