import { useEffect, useRef, useState } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { Link, useNavigate } from "react-router-dom"

import { sections } from "../data/sections"

function MarkdownPage({ file, index, title }) {
  const [content, setContent] = useState("")
  const [visible, setVisible] = useState(false)

  const navigate = useNavigate()
  const containerRef = useRef(null)
  const contentAreaRef = useRef(null)
  const innerContentRef = useRef(null)
  const [scale, setScale] = useState(1)
  const [summarizeMode, setSummarizeMode] = useState(false)
  const [summarizedContent, setSummarizedContent] = useState(null)

  const previous = sections[index - 1]
  const next = sections[index + 1]
  const currentSlide = index + 1
  const totalSlides = sections.length
  useEffect(() => {
    fetch(file)
      .then((res) => res.text())
      .then((text) => setContent(text))
  }, [file])

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
        }
      },
      { threshold: 0.1 }
    )

    if (containerRef.current) {
      observer.observe(containerRef.current)
    }

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const MIN_SCALE = 0.65
    let mounted = true

    function fitContent() {
      const area = contentAreaRef.current
      const inner = innerContentRef.current
      if (!area || !inner || !mounted) return

      const availableH = area.clientHeight
      const contentH = inner.scrollHeight

      const ratio = availableH / contentH
      const newScale = Math.min(1, ratio)

      setScale((s) => {
        if (Math.abs(s - newScale) < 0.01) return s
        return newScale
      })

      // If the required scale is too small, prepare a short summarized version
      if (newScale < MIN_SCALE) {
        if (!summarizedContent) {
          const parts = content.split(/\n\s*\n/).filter(Boolean)
          const summaryParts = parts.slice(0, 6).map((p) => {
            const firstLine = p.split("\n")[0]
            const sentence = firstLine.split(/(?<=[.?!])\s+/)[0]
            return sentence && sentence.length > 0 ? sentence : firstLine
          })
          const short = summaryParts.join("\n\n")
          setSummarizedContent(short)
        }
        setSummarizeMode(true)
      } else {
        setSummarizeMode(false)
      }
    }

    // initial fit and resize handling
    fitContent()
    const resizeHandler = () => fitContent()
    window.addEventListener("resize", resizeHandler)

    // re-fit when images load inside the rendered markdown
    const imgs = innerContentRef.current
      ? Array.from(innerContentRef.current.querySelectorAll("img"))
      : []
    const onImgLoad = () => fitContent()
    imgs.forEach((img) => img.addEventListener("load", onImgLoad))

    // re-run after a short delay to allow fonts/layout to stabilise
    const t = setTimeout(fitContent, 350)

    return () => {
      mounted = false
      window.removeEventListener("resize", resizeHandler)
      imgs.forEach((img) => img.removeEventListener("load", onImgLoad))
      clearTimeout(t)
    }
  }, [content, summarizedContent])

  useEffect(() => {
    function onKey(e) {
      if (e.key === "ArrowLeft" && previous) {
        navigate(previous.path)
      }
      if (e.key === "ArrowRight" && next) {
        navigate(next.path)
      }
    }

    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [previous, next, navigate])

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 sm:px-6 py-4">

      <div className="w-full flex justify-center">
        <div className="w-full max-w-[1280px] aspect-video">
          <div
            ref={containerRef}
            className={`h-full flex flex-col justify-between

              bg-[#f8f1e7]/90
              dark:bg-slate-900/90

              text-[#3b2f2f]
              dark:text-slate-100

              backdrop-blur-xl

              border border-[#e8d9c8]
              dark:border-slate-800

              rounded-[1.2rem]

              shadow-[0_0_70px_rgba(0,0,0,0.12)]
              dark:shadow-[0_0_70px_rgba(34,211,238,0.18)]

              p-6 sm:p-8 lg:p-10

              transition-all duration-700

              ${
                visible
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-6"
              }
            `}
          >

            <section className="mb-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between w-full">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-rose-300 text-[#3b2f2f] dark:bg-cyan-500 dark:text-slate-950 font-semibold text-lg">
                    {currentSlide}
                  </span>

                  <div className="text-left">
                    <p className="text-xs tracking-[0.3em] uppercase text-[#8b6f6f] dark:text-slate-500">
                      Slide {currentSlide} / {totalSlides}
                    </p>
                    <h1 className="text-3xl sm:text-4xl font-black text-[#3b2f2f] dark:text-slate-100 leading-tight">
                      {title}
                    </h1>
                  </div>
                </div>

                <p className="text-sm text-[#5c4b4b] dark:text-slate-400">
                  Usa ← / → para avanzar.
                </p>
              </div>
            </section>

            <div ref={contentAreaRef} className="flex-1 min-h-0 overflow-hidden">
              <article
                ref={innerContentRef}
                className="h-full pr-2 pt-2"
                style={{
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                }}
              >
                <div className="space-y-4 text-base sm:text-lg leading-relaxed">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {summarizeMode && summarizedContent ? summarizedContent : content}
                  </ReactMarkdown>
                </div>
              </article>
            </div>

            <footer
              className="
                mt-6 pt-4
                border-t border-[#dbc9b8] dark:border-slate-700
                text-center
              "
            >

              <p className="text-[#5c4b4b] dark:text-slate-400 text-sm">
                Proyecto académico BEIETI — Etiann Beiza
              </p>

              <p className="text-[#7a6767] dark:text-slate-500 text-xs mt-1">
                Análisis jurídico y técnico del caso Uber 2016
              </p>

            </footer>

          </div>
        </div>
      </div>

    </main>
  )
}

export default MarkdownPage