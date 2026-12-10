// @vitest-environment node
import React from 'react'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import path from 'node:path'
import { renderToBuffer } from '@react-pdf/renderer'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { recruitmentReport } from '@/test/fixtures/recruitmentReport'
import {
  RecruitmentReportDocument,
  registerReportFonts,
} from './RecruitmentPdf'

vi.mock('@/api/applicationWorkspace', () => ({ saveDownloadedFile: vi.fn() }))

describe('real visual PDF generation', () => {
  let server: Server
  let root: string
  beforeAll(async () => {
    // Exercise browser-style asset URLs on Windows too: drive-letter paths are
    // interpreted as URL schemes by the image renderer, not local image files.
    const assets = new Map<string, Buffer>(
      await Promise.all(
        [
          'report-logo.png',
          'fonts/geist/Geist-Regular.ttf',
          'fonts/geist/Geist-SemiBold.ttf',
        ].map(
          async (file) =>
            [`/${file}`, await readFile(path.resolve('public', file))] as const,
        ),
      ),
    )
    server = createServer((req, res) => {
      const data = assets.get(req.url || '')
      if (!data) {
        res.writeHead(404).end()
        return
      }
      res
        .writeHead(200, {
          'Content-Type': req.url?.endsWith('.png') ? 'image/png' : 'font/ttf',
        })
        .end(data)
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    root = `http://127.0.0.1:${(server.address() as { port: number }).port}`
    registerReportFonts(root)
  })
  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()))
  })
  for (const [name, options] of [
    ['standard', {}],
    ['empty', { empty: true }],
    ['large-long-titles', { large: true }],
    ['full-year', { days: 366 }],
    ['today-in-progress', { days: 1 }],
    ['unequal-custom-comparison', { days: 7, comparisonDays: 90 }],
    ['unequal-full-year-large', { days: 366, comparisonDays: 7, large: true }],
    ['unequal-empty', { days: 1, comparisonDays: 366, empty: true }],
    ['unequal-overlap-in-progress', { days: 7, comparisonDays: 90 }],
  ] as const)
    it(`embeds assets and generates exactly two A4 pages for ${name}`, async () => {
      const report = recruitmentReport(options)
      if (name === 'unequal-overlap-in-progress') {
        const period = report.recruitment.period
        period.incomplete =
          period.previousIncomplete =
          period.overlapping =
            true
        report.generatedAt = `${period.throughDate}T10:00:00Z`
        for (const source of [
          report.recruitment.applications,
          report.recruitment.registrations,
          report.recruitment.reviews!,
        ]) {
          source.previousDaily.forEach((day, index) => {
            day.date = new Date(
              Date.parse(period.throughDate) +
                (index + 1 - source.previousDaily.length) * 86400000,
            )
              .toISOString()
              .slice(0, 10)
          })
        }
        period.previousFromDate =
          report.recruitment.applications.previousDaily[0].date
        period.previousThroughDate = period.throughDate
      }
      if (name === 'today-in-progress') {
        report.recruitment.period.incomplete = true
        report.recruitment.period.preset = 'today'
        report.recruitment.period.fromDate =
          report.recruitment.period.throughDate = '2026-09-27'
        report.recruitment.period.previousFromDate =
          report.recruitment.period.previousThroughDate = '2026-09-26'
        for (const source of [
          report.recruitment.applications,
          report.recruitment.registrations,
          report.recruitment.reviews!,
        ]) {
          source.daily[0].date = '2026-09-27'
          source.previousDaily[0].date = '2026-09-26'
        }
      }
      const bytes = await renderToBuffer(
        <RecruitmentReportDocument report={report} assetRoot={root} />,
      )
      if (process.env.REPORT_ARTIFACT_DIR) {
        await mkdir(process.env.REPORT_ARTIFACT_DIR, { recursive: true })
        await writeFile(
          path.join(process.env.REPORT_ARTIFACT_DIR, `${name}.pdf`),
          bytes,
        )
      }
      expect(bytes.subarray(0, 5).toString()).toBe('%PDF-')
      expect(
        bytes.toString('latin1').match(/\/Type \/Page\b/g) || [],
      ).toHaveLength(2)
      const sizes = [
        ...bytes
          .toString('latin1')
          .matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g),
      ]
      expect(sizes).toHaveLength(2)
      for (const [, width, height] of sizes) {
        expect(Number(width)).toBeCloseTo(595.28, 1)
        expect(Number(height)).toBeCloseTo(841.89, 1)
      }
      expect(bytes.toString('latin1')).toContain('/FontFile2')
      expect(bytes.toString('latin1')).toContain('/Subtype /Image')
    }, 60000)
})
