import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Upload, Code2, ArrowLeft, FileArchive,
  CheckCircle2, AlertCircle, Loader2,
  Sparkles, FolderOpen, X, Zap
} from 'lucide-react'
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

  const handleFile = useCallback((f: File) => {
    if (!f.name.toLowerCase().endsWith('.zip')) {
      setError('Only .zip files are accepted.')
      return
    }

    if (f.size > 100 * 1024 * 1024) {
      setError('File size must be below 100 MB.')
      return
    }

    setFile(f)
    setError('')

    setProjectName(current =>
      current || f.name.replace(/\.zip$/i, '')
    )
  }, [])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)

    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }, [handleFile])

  const submit = async () => {
    if (!file) return

    setStage('uploading')
    setError('')

    try {
      const proj = await uploadRepository(
        file,
        projectName || file.name,
        setProgress
      )

      setStage('analyzing')
      await analyzeProject(proj.id)

      setStage('done')

      setTimeout(() => {
        navigate(`/explorer/${proj.id}`)
      }, 1500)

    } catch (e: unknown) {
      setStage('error')

      const err = e as {
        response?: { data?: { detail?: string } }
        message?: string
      }

      setError(
        err.response?.data?.detail ||
        err.message ||
        'Upload failed'
      )
    }
  }

  const busy = stage !== 'idle'

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#080716] text-white">

      {/* Background glow */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-40 left-1/4 w-96 h-96 rounded-full bg-purple-600/15 blur-[130px]" />
        <div className="absolute top-1/2 -right-40 w-96 h-96 rounded-full bg-violet-500/15 blur-[130px]" />
        <div className="absolute -bottom-40 left-1/4 w-96 h-96 rounded-full bg-fuchsia-600/10 blur-[130px]" />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-white/10 bg-[#0D0B20]/70 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">

          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/')}
              className="p-2.5 rounded-xl border border-white/10 hover:border-purple-400/50 hover:bg-purple-500/10 transition-all"
            >
              <ArrowLeft size={19} />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center shadow-lg shadow-purple-500/30">
                <Code2 size={21} />
              </div>

              <div>
                <div className="font-black text-xl tracking-wider">
                  SYNTARA
                </div>
                <div className="text-[10px] text-purple-300 tracking-[3px]">
                  CODE INTELLIGENCE
                </div>
              </div>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-sm text-purple-200">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            Analysis Engine Ready
          </div>

        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 max-w-4xl mx-auto px-5 py-12 md:py-20">

        {/* Heading */}
        <div className="text-center mb-12">

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-purple-400/30 bg-purple-500/10 text-purple-300 text-sm mb-7">
            <Sparkles size={15} />
            Intelligent Repository Analyzer
          </div>

          <h1 className="text-4xl md:text-6xl font-black tracking-tight mb-5">
            Upload Your{' '}
            <span className="bg-gradient-to-r from-violet-400 via-purple-400 to-fuchsia-400 bg-clip-text text-transparent">
              Codebase.
            </span>
          </h1>

          <p className="text-gray-400 text-base md:text-lg max-w-xl mx-auto leading-relaxed">
            Discover your software architecture.
            Visualize dependencies, explore functions
            and understand your code with SYNTARA.
          </p>

        </div>

        {/* Project name */}
        <div className="mb-7">
          <label className="block text-sm font-semibold text-purple-200 mb-3">
            Project Name
          </label>

          <input
            type="text"
            value={projectName}
            onChange={e => setProjectName(e.target.value)}
            placeholder="Enter your project name"
            disabled={busy}
            className="w-full px-5 py-4 rounded-xl border border-purple-400/20 bg-[#15122B]/80 text-white placeholder-gray-500 focus:outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-500/20 transition-all disabled:opacity-50"
          />
        </div>

        {/* Upload container */}
        <div
          onDragOver={e => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={e => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setDragging(false)
            }
          }}
          onDrop={onDrop}
          className={`relative p-5 md:p-10 rounded-[28px] border transition-all duration-300
            bg-gradient-to-br from-[#17132F]/95 via-[#111329]/95 to-[#111B32]/95
            shadow-2xl shadow-purple-950/30
            ${dragging
              ? 'border-purple-400 ring-2 ring-purple-500/30 scale-[1.01]'
              : 'border-purple-400/30 hover:border-purple-400/60'
            }`}
        >

          {/* Inner upload zone */}
          <div className={`rounded-2xl border-2 border-dashed p-8 md:p-12 text-center transition-all duration-300
            ${dragging
              ? 'border-purple-400 bg-purple-500/10'
              : 'border-purple-300/20 bg-[#0C0B20]/60 hover:bg-purple-500/5'
            }`}>

            {file ? (

              <div className="flex flex-col items-center gap-4">

                <div className="w-20 h-20 rounded-2xl bg-purple-500/15 border border-purple-400/40 flex items-center justify-center shadow-lg shadow-purple-500/20">
                  <FileArchive size={38} className="text-purple-300" />
                </div>

                <div className="font-bold text-lg break-all">
                  {file.name}
                </div>

                <div className="text-sm text-gray-400">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </div>

                {stage === 'idle' && (
                  <button
                    onClick={() => {
                      setFile(null)
                      setProjectName('')
                      setError('')
                      if (inputRef.current) inputRef.current.value = ''
                    }}
                    className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300"
                  >
                    <X size={15} />
                    Remove file
                  </button>
                )}

                <div className="text-sm text-green-400 flex items-center gap-2">
                  <CheckCircle2 size={16} />
                  Repository selected
                </div>

              </div>

            ) : (

              <div className="flex flex-col items-center">

                {/* Folder icon */}
                <div className="w-28 h-28 rounded-[28px] border border-purple-400/40 bg-gradient-to-br from-purple-500/20 to-violet-900/30 flex items-center justify-center mb-8 shadow-[0_0_50px_rgba(139,92,246,0.18)]">
                  <FolderOpen
                    size={53}
                    strokeWidth={1.7}
                    className="text-purple-300"
                  />
                </div>

                <h2 className="text-2xl md:text-3xl font-bold mb-4">
                  {dragging
                    ? 'Drop Your Repository Here'
                    : 'Drag & Drop Your Repository Here'}
                </h2>

                <p className="text-gray-400 text-lg mb-8">
                  or
                </p>

                <input
                  ref={inputRef}
                  type="file"
                  accept=".zip,application/zip"
                  className="hidden"
                  onChange={e => {
                    const selected = e.target.files?.[0]
                    if (selected) handleFile(selected)
                    e.target.value = ''
                  }}
                />

                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  disabled={busy}
                  className="flex items-center justify-center gap-3 px-9 py-4 rounded-xl font-bold text-lg text-white bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 shadow-xl shadow-purple-600/25 hover:shadow-purple-500/40 hover:-translate-y-1 transition-all disabled:opacity-50"
                >
                  <Upload size={22} />
                  Browse Files
                </button>

                <p className="text-gray-500 text-sm mt-7">
                  Supports ZIP repository archives
                </p>

                <p className="text-gray-600 text-xs mt-2">
                  Maximum file size: 100 MB
                </p>

              </div>
            )}

          </div>

          {/* Divider */}
          <div className="flex items-center gap-5 my-8">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-purple-400/40 to-purple-400/10" />
            <span className="text-purple-300 font-semibold tracking-widest text-sm">
              SYNTARA
            </span>
            <div className="flex-1 h-px bg-gradient-to-l from-transparent via-purple-400/40 to-purple-400/10" />
          </div>

          {/* Upload button */}
          <button
            onClick={submit}
            disabled={!file || busy}
            className="w-full py-5 rounded-xl flex items-center justify-center gap-3 font-bold text-lg text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-purple-500 shadow-lg shadow-purple-600/20 hover:shadow-purple-500/40 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {busy ? (
              <>
                <Loader2 size={21} className="animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Zap size={21} />
                Upload & Analyze
              </>
            )}
          </button>

          {/* Status */}
          {stage !== 'idle' && stage !== 'error' && (
            <div className="mt-6 p-5 rounded-xl border border-purple-400/20 bg-purple-500/5">

              {stage === 'uploading' && (
                <>
                  <div className="flex justify-between text-sm mb-3">
                    <span className="text-gray-300">Uploading repository...</span>
                    <span className="text-purple-300 font-bold">{progress}%</span>
                  </div>

                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-400 rounded-full transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </>
              )}

              {stage === 'analyzing' && (
                <div className="flex items-center gap-3 text-purple-200">
                  <Loader2 size={20} className="animate-spin text-purple-400" />
                  Analyzing codebase with Python AST...
                </div>
              )}

              {stage === 'done' && (
                <div className="flex items-center gap-3 text-green-400">
                  <CheckCircle2 size={20} />
                  Analysis complete! Opening Explorer...
                </div>
              )}

            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-5 p-4 rounded-xl border border-red-500/30 bg-red-500/10 flex items-start gap-3 text-red-300 text-sm">
              <AlertCircle size={19} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="mt-9 flex flex-col items-center text-center gap-3">

          <div className="flex items-center gap-2 text-gray-400 text-sm">
            <CheckCircle2 size={16} className="text-purple-400" />
            Your source code is never executed.
          </div>

          <p className="text-xs text-gray-600 max-w-lg leading-relaxed">
            SYNTARA statically analyzes your source files.
            Virtual environments, build artifacts and binary
            files are ignored by the analyzer.
          </p>

          <div className="mt-4 text-[11px] tracking-[4px] text-purple-400/60 font-semibold">
            SYNTARA • INTELLIGENT CODE EXPLORATION
          </div>

        </div>

      </main>
    </div>
  )
                  }
