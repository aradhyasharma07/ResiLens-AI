from __future__ import annotations

import io
import math
import os
import re
from datetime import datetime, timezone
from typing import Any, Optional
from xml.sax.saxutils import escape

from reportlab.graphics.shapes import Circle, Drawing, Polygon, Rect, String, Wedge
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    HRFlowable,
    KeepTogether,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

# ResiLens AI Brand Palette
COLOR_FOREST_DARK = colors.HexColor("#10261E")
COLOR_FOREST = colors.HexColor("#176B47")
COLOR_EMERALD = colors.HexColor("#2D9E6E")
COLOR_EMERALD_BRIGHT = colors.HexColor("#50E3A4")
COLOR_IVORY = colors.HexColor("#F8F7F3")
COLOR_STONE = colors.HexColor("#F2EFE8")
COLOR_BORDER = colors.HexColor("#DDD7CA")
COLOR_INK = colors.HexColor("#111613")
COLOR_MUTED = colors.HexColor("#5C5850")
COLOR_SOFT_GREEN = colors.HexColor("#E7F5EB")
COLOR_SOFT_ROSE = colors.HexColor("#FDECEC")
COLOR_ROSE = colors.HexColor("#B91C1C")
COLOR_SOFT_AMBER = colors.HexColor("#FEF3C7")
COLOR_AMBER = colors.HexColor("#92400E")

PAGE_WIDTH, PAGE_HEIGHT = A4
MARGIN_X = 16 * mm
TOP_MARGIN = 26 * mm
BOTTOM_MARGIN = 18 * mm
CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN_X

METHODOLOGY_LIMITATIONS = (
    "Methodology & Limitations: Overall compatibility is a heuristic weighted average of "
    "available components (base weights: 50% Skills Match, 30% TF-IDF Textual Similarity, "
    "20% Experience Fit, redistributed proportionally when a component is unavailable). "
    "Skills Match relies on a curated technical taxonomy and may not detect niche or "
    "unconventionally abbreviated skills. Textual Similarity reflects lexical overlap "
    "rather than deep semantic understanding. Experience Fit evaluates explicit years and "
    "date spans when stated. Compatibility scores are not calibrated probabilities of "
    "hiring success."
)

HUMAN_REVIEW_NOTICE = (
    "Human-Review Disclaimer: This report is generated strictly for decision support to "
    "assist qualified human reviewers. It must not be used as an automated employment "
    "decision or the sole basis for candidate selection or rejection."
)


def sanitize_report_filename(raw_filename: Optional[str]) -> str:
    base = os.path.basename(raw_filename or "Resume")
    stem, _ext = os.path.splitext(base)
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", stem).strip("._-")
    cleaned = re.sub(r"_+", "_", cleaned)[:64] or "Resume"
    return f"ResiLens_Analysis_{cleaned}.pdf"


def format_weight_percent(weight: Any) -> str:
    if not isinstance(weight, (int, float)):
        return "0%"
    pct = round(float(weight) * 100, 1)
    if pct.is_integer():
        return f"{int(pct)}%"
    return f"{pct}%"


def format_metric_value(val: Any) -> str:
    if isinstance(val, (int, float)):
        pct = round(float(val), 1)
        if pct.is_integer():
            return f"{int(pct)}%"
        return f"{pct}%"
    return "Unavailable"


def _xml_safe(text: str) -> str:
    return escape(text or "", {'"': "&quot;", "'": "&apos;"})


def _inline_markdown_to_rl(text: str) -> str:
    """Convert inline Markdown (bold, italic, code) safely to ReportLab XML markup."""
    escaped = _xml_safe(text)
    escaped = re.sub(
        r"`([^`]+)`",
        r'<font name="Courier" size="8.5">\1</font>',
        escaped,
    )
    escaped = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", escaped)
    escaped = re.sub(r"\*([^*]+)\*", r"<i>\1</i>", escaped)
    return escaped


def _create_styles() -> dict[str, ParagraphStyle]:
    base = getSampleStyleSheet()
    return {
        "section_heading": ParagraphStyle(
            "ResiSectionHeading",
            parent=base["Heading2"],
            fontName="Times-Bold",
            fontSize=13,
            leading=16,
            textColor=COLOR_FOREST_DARK,
            spaceBefore=10,
            spaceAfter=5,
            keepWithNext=True,
        ),
        "sub_heading": ParagraphStyle(
            "ResiSubHeading",
            parent=base["Heading3"],
            fontName="Helvetica-Bold",
            fontSize=10,
            leading=13.5,
            textColor=COLOR_FOREST,
            spaceBefore=6,
            spaceAfter=3,
            keepWithNext=True,
        ),
        "body": ParagraphStyle(
            "ResiBody",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9.3,
            leading=13.5,
            textColor=COLOR_INK,
            spaceAfter=4,
        ),
        "muted": ParagraphStyle(
            "ResiMuted",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.5,
            leading=12,
            textColor=COLOR_MUTED,
            spaceAfter=3,
        ),
        "bullet": ParagraphStyle(
            "ResiBullet",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9.2,
            leading=13.2,
            leftIndent=12,
            firstLineIndent=-8,
            textColor=COLOR_INK,
            spaceAfter=3,
        ),
        "mono_small": ParagraphStyle(
            "ResiMonoSmall",
            parent=base["Normal"],
            fontName="Courier",
            fontSize=8.2,
            leading=11.5,
            textColor=COLOR_INK,
            spaceAfter=3,
        ),
        "table_header": ParagraphStyle(
            "ResiTableHeader",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=8.5,
            leading=11,
            textColor=colors.white,
        ),
        "table_cell": ParagraphStyle(
            "ResiTableCell",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.5,
            leading=11.5,
            textColor=COLOR_INK,
        ),
        "label_small": ParagraphStyle(
            "ResiLabelSmall",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=7.8,
            leading=10,
            textColor=COLOR_MUTED,
        ),
        "value_medium": ParagraphStyle(
            "ResiValueMedium",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9.5,
            leading=12.5,
            textColor=COLOR_INK,
        ),
    }


def _build_circular_gauge(score: Optional[float], label: str) -> Drawing:
    size = 96
    d = Drawing(size, size)
    cx, cy, r_outer, thickness = size / 2, size / 2, 41, 8.5

    # Track ring
    d.add(
        Circle(
            cx,
            cy,
            r_outer - thickness / 2,
            strokeColor=COLOR_BORDER,
            strokeWidth=thickness,
            fillColor=None,
        )
    )

    if isinstance(score, (int, float)):
        clamped = max(0.0, min(100.0, float(score)))
        if clamped > 0:
            # Draw arc clockwise from top (90 deg) using small polygon segments
            steps = max(8, int(clamped * 0.72))
            r_mid = r_outer - thickness / 2
            half_t = thickness / 2
            pts_outer: list[float] = []
            pts_inner: list[float] = []
            start_deg = 90.0
            sweep_deg = 360.0 * (clamped / 100.0)
            for i in range(steps + 1):
                ang = math.radians(start_deg - (sweep_deg * i / steps))
                pts_outer.extend([cx + (r_mid + half_t) * math.cos(ang), cy + (r_mid + half_t) * math.sin(ang)])
            for i in range(steps, -1, -1):
                ang = math.radians(start_deg - (sweep_deg * i / steps))
                pts_inner.extend([cx + (r_mid - half_t) * math.cos(ang), cy + (r_mid - half_t) * math.sin(ang)])
            d.add(
                Polygon(
                    pts_outer + pts_inner,
                    fillColor=COLOR_EMERALD,
                    strokeColor=None,
                )
            )
        score_text = format_metric_value(clamped)
    else:
        score_text = "N/A"

    d.add(
        String(
            cx,
            cy + 2,
            score_text,
            textAnchor="middle",
            fontName="Helvetica-Bold",
            fontSize=15,
            fillColor=COLOR_FOREST_DARK,
        )
    )
    d.add(
        String(
            cx,
            cy - 11,
            label,
            textAnchor="middle",
            fontName="Helvetica",
            fontSize=7,
            fillColor=COLOR_MUTED,
        )
    )
    return d


def _build_metric_bar(percent: Optional[float], width: float = 104) -> Drawing:
    h = 7
    d = Drawing(width, h + 2)
    d.add(Rect(0, 1, width, h, rx=3.5, ry=3.5, fillColor=COLOR_STONE, strokeColor=None))
    if isinstance(percent, (int, float)):
        clamped = max(0.0, min(100.0, float(percent)))
        fill_w = max(0.0, (clamped / 100.0) * width)
        if fill_w > 0:
            bar_color = COLOR_FOREST if clamped >= 65 else COLOR_EMERALD if clamped >= 35 else COLOR_AMBER
            d.add(Rect(0, 1, fill_w, h, rx=3.5, ry=3.5, fillColor=bar_color, strokeColor=None))
    return d


def _markdown_to_flowables(md_text: str, styles: dict[str, ParagraphStyle]) -> list[Any]:
    flowables: list[Any] = []
    if not md_text or not md_text.strip():
        flowables.append(Paragraph("No feedback recorded.", styles["muted"]))
        return flowables

    lines = md_text.replace("\r\n", "\n").split("\n")
    idx = 0
    while idx < len(lines):
        raw = lines[idx].strip()
        if not raw:
            idx += 1
            continue

        # Markdown table detection
        if raw.startswith("|") and idx + 1 < len(lines) and re.match(r"^\|[\s:|-]+\|?$", lines[idx + 1].strip()):
            table_lines = [raw]
            idx += 2  # skip separator row
            while idx < len(lines) and lines[idx].strip().startswith("|"):
                table_lines.append(lines[idx].strip())
                idx += 1
            parsed_rows: list[list[Paragraph]] = []
            for r_i, tline in enumerate(table_lines):
                cells = [c.strip() for c in tline.strip("|").split("|")]
                cell_style = styles["table_header"] if r_i == 0 else styles["table_cell"]
                parsed_rows.append([Paragraph(_inline_markdown_to_rl(c), cell_style) for c in cells])
            if parsed_rows:
                col_count = max(len(r) for r in parsed_rows)
                norm_rows = [r + [Paragraph("", styles["table_cell"])] * (col_count - len(r)) for r in parsed_rows]
                col_w = CONTENT_WIDTH / max(1, col_count)
                tbl = Table(norm_rows, colWidths=[col_w] * col_count, repeatRows=1)
                tbl.setStyle(
                    TableStyle(
                        [
                            ("BACKGROUND", (0, 0), (-1, 0), COLOR_FOREST_DARK),
                            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, COLOR_IVORY]),
                            ("GRID", (0, 0), (-1, -1), 0.5, COLOR_BORDER),
                            ("VALIGN", (0, 0), (-1, -1), "TOP"),
                            ("TOPPADDING", (0, 0), (-1, -1), 5),
                            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                            ("LEFTPADDING", (0, 0), (-1, -1), 6),
                            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                        ]
                    )
                )
                flowables.append(Spacer(1, 3))
                flowables.append(tbl)
                flowables.append(Spacer(1, 5))
            continue

        # Headings
        if raw.startswith("### "):
            flowables.append(Paragraph(_inline_markdown_to_rl(raw[4:].strip()), styles["sub_heading"]))
            idx += 1
            continue
        if raw.startswith("## ") or raw.startswith("# "):
            heading_txt = raw.lstrip("#").strip()
            flowables.append(Paragraph(_inline_markdown_to_rl(heading_txt), styles["sub_heading"]))
            idx += 1
            continue

        # Bullet list
        if raw.startswith("- ") or raw.startswith("* "):
            flowables.append(Paragraph(f"• {_inline_markdown_to_rl(raw[2:].strip())}", styles["bullet"]))
            idx += 1
            continue

        # Numbered list
        num_match = re.match(r"^(\d+)\.\s+(.*)$", raw)
        if num_match:
            flowables.append(
                Paragraph(
                    f"<b>{num_match.group(1)}.</b> {_inline_markdown_to_rl(num_match.group(2).strip())}",
                    styles["bullet"],
                )
            )
            idx += 1
            continue

        # Regular paragraph
        flowables.append(Paragraph(_inline_markdown_to_rl(raw), styles["body"]))
        idx += 1

    return flowables


class _NumberedReportCanvas(canvas.Canvas):
    def __init__(self, *args: Any, report_title: str = "", file_label: str = "", **kwargs: Any):
        super().__init__(*args, **kwargs)
        self._saved_page_states: list[dict[str, Any]] = []
        self._report_title = report_title
        self._file_label = file_label

    def showPage(self) -> None:
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self) -> None:
        total_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self._draw_chrome(total_pages)
            super().showPage()
        super().save()

    def _draw_chrome(self, total_pages: int) -> None:
        page_num = self._pageNumber
        self.saveState()

        if page_num == 1:
            # Hero forest-green header banner
            banner_h = 21 * mm
            self.setFillColor(COLOR_FOREST_DARK)
            self.rect(0, PAGE_HEIGHT - banner_h, PAGE_WIDTH, banner_h, fill=1, stroke=0)

            self.setFillColor(colors.white)
            self.setFont("Times-Italic", 19)
            self.drawString(MARGIN_X, PAGE_HEIGHT - 12.5 * mm, "ResiLens")
            title_w = self.stringWidth("ResiLens", "Times-Italic", 19)
            self.setFillColor(COLOR_EMERALD_BRIGHT)
            self.drawString(MARGIN_X + title_w + 1, PAGE_HEIGHT - 12.5 * mm, ".AI")

            self.setFillColor(colors.HexColor("#D2E3DA"))
            self.setFont("Helvetica", 8.5)
            self.drawRightString(
                PAGE_WIDTH - MARGIN_X,
                PAGE_HEIGHT - 10.5 * mm,
                self._report_title,
            )
            self.setFont("Helvetica", 7.5)
            self.drawRightString(
                PAGE_WIDTH - MARGIN_X,
                PAGE_HEIGHT - 15 * mm,
                f"Generated {datetime.now(timezone.utc).strftime('%d %b %Y, %H:%M UTC')}",
            )
        else:
            # Compact running header on pages 2+
            header_y = PAGE_HEIGHT - 13 * mm
            self.setFillColor(COLOR_FOREST_DARK)
            self.setFont("Times-Italic", 11.5)
            self.drawString(MARGIN_X, header_y, "ResiLens")
            tw = self.stringWidth("ResiLens", "Times-Italic", 11.5)
            self.setFillColor(COLOR_FOREST)
            self.drawString(MARGIN_X + tw + 1, header_y, ".AI")

            self.setFillColor(COLOR_MUTED)
            self.setFont("Helvetica", 8)
            self.drawRightString(PAGE_WIDTH - MARGIN_X, header_y, self._file_label[:65])

            self.setStrokeColor(COLOR_BORDER)
            self.setLineWidth(0.6)
            self.line(MARGIN_X, PAGE_HEIGHT - 16 * mm, PAGE_WIDTH - MARGIN_X, PAGE_HEIGHT - 16 * mm)

        # Footer on every page
        footer_y = 10 * mm
        self.setStrokeColor(COLOR_BORDER)
        self.setLineWidth(0.6)
        self.line(MARGIN_X, 14.5 * mm, PAGE_WIDTH - MARGIN_X, 14.5 * mm)

        self.setFillColor(COLOR_MUTED)
        self.setFont("Helvetica", 7.5)
        self.drawString(
            MARGIN_X,
            footer_y,
            "ResiLens AI Decision-Support Report · Supports Human Review Only",
        )
        self.drawRightString(
            PAGE_WIDTH - MARGIN_X,
            footer_y,
            f"Page {page_num} of {total_pages}",
        )
        self.restoreState()


def generate_analysis_pdf(analysis: dict[str, Any]) -> tuple[bytes, str]:
    """
    Generate an in-memory A4 PDF report strictly from a stored analysis record.
    Returns (pdf_bytes, download_filename).
    """
    styles = _create_styles()
    buf = io.BytesIO()

    file_name = str(analysis.get("fileName") or "Resume")
    download_filename = sanitize_report_filename(file_name)
    is_legacy = bool(analysis.get("isLegacyRecord"))
    analysis_mode = "Deep Analysis" if analysis.get("analysisMode") == "deep" else "Standard"
    analyzed_time = str(analysis.get("time") or "N/A")
    feedback_source = analysis.get("feedbackSource")
    feedback_model = analysis.get("feedbackModel")

    if is_legacy:
        feedback_source_label = "Legacy Record"
    elif feedback_source == "fallback":
        feedback_source_label = "Deterministic Fallback (AI Unavailable)"
    else:
        feedback_source_label = "AI-Generated"
    if feedback_model and feedback_source == "ai":
        feedback_source_label = f"{feedback_source_label} ({feedback_model})"

    matched_skills: list[str] = list(analysis.get("matchedSkills") or [])
    missing_skills: list[str] = list(analysis.get("missingSkills") or [])
    total_jd_skills = len(matched_skills) + len(missing_skills)

    breakdown = analysis.get("scoreBreakdown") or {}
    weights = breakdown.get("weights") or {}
    exp_evidence = str(
        breakdown.get("experienceEvidence")
        or "Experience duration evidence unavailable for this record."
    )

    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=MARGIN_X,
        rightMargin=MARGIN_X,
        topMargin=TOP_MARGIN,
        bottomMargin=BOTTOM_MARGIN,
        title=f"ResiLens AI — {file_name}",
        author="ResiLens AI",
    )

    story: list[Any] = []

    # Title + Metadata Grid
    story.append(
        Paragraph(
            f"Candidate Evaluation Report — {_xml_safe(file_name)}",
            ParagraphStyle(
                "DocTitle",
                fontName="Times-Bold",
                fontSize=16,
                leading=20,
                textColor=COLOR_INK,
                spaceAfter=6,
            ),
        )
    )

    meta_rows = [
        [
            Paragraph("<b>RESUME FILE</b>", styles["label_small"]),
            Paragraph("<b>ANALYZED ON</b>", styles["label_small"]),
            Paragraph("<b>ANALYSIS MODE</b>", styles["label_small"]),
            Paragraph("<b>FEEDBACK SOURCE</b>", styles["label_small"]),
        ],
        [
            Paragraph(_xml_safe(file_name), styles["value_medium"]),
            Paragraph(_xml_safe(analyzed_time), styles["body"]),
            Paragraph(_xml_safe(analysis_mode), styles["body"]),
            Paragraph(_xml_safe(feedback_source_label), styles["body"]),
        ],
    ]
    meta_table = Table(
        meta_rows,
        colWidths=[CONTENT_WIDTH * 0.37, CONTENT_WIDTH * 0.19, CONTENT_WIDTH * 0.16, CONTENT_WIDTH * 0.28],
    )
    meta_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), COLOR_IVORY),
                ("BOX", (0, 0), (-1, -1), 0.7, COLOR_BORDER),
                ("INNERGRID", (0, 0), (-1, -1), 0.4, COLOR_BORDER),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]
        )
    )
    story.append(meta_table)
    story.append(Spacer(1, 10))

    # Compatibility Summary Panel (Gauge + Horizontal Metric Bars + Effective Weights)
    if is_legacy:
        overall_val = None
        gauge_label = "LEGACY"
        summary_title = "Legacy Record (Pre-Phase 3 JD Matching)"
    else:
        overall_val = analysis.get("overallScore")
        gauge_label = "JD MATCH"
        summary_title = "Resume-to-JD Compatibility Overview"

    gauge_drawing = _build_circular_gauge(overall_val, gauge_label)

    skills_val = analysis.get("skillsMatch")
    sim_val = analysis.get("textualSimilarity")
    exp_val = analysis.get("experienceFit")

    metrics_rows = [
        [
            Paragraph(f"<b>{summary_title}</b>", styles["sub_heading"]),
            Paragraph("", styles["label_small"]),
            Paragraph("<b>WEIGHT</b>", styles["label_small"]),
        ],
        [
            Paragraph(
                f"<b>Skills Match</b> <font size='8' color='#5C5850'>({len(matched_skills)}/{total_jd_skills} raw JD skills)</font>",
                styles["body"],
            ),
            _build_metric_bar(skills_val),
            Paragraph(
                f"<b>{format_metric_value(skills_val)}</b>  <font size='8' color='#5C5850'>({format_weight_percent(weights.get('skillsMatch', 0))})</font>",
                styles["body"],
            ),
        ],
        [
            Paragraph("<b>Textual Similarity</b> <font size='8' color='#5C5850'>(TF-IDF)</font>", styles["body"]),
            _build_metric_bar(sim_val),
            Paragraph(
                f"<b>{format_metric_value(sim_val)}</b>  <font size='8' color='#5C5850'>({format_weight_percent(weights.get('textualSimilarity', 0))})</font>",
                styles["body"],
            ),
        ],
        [
            Paragraph("<b>Experience Fit</b>", styles["body"]),
            _build_metric_bar(exp_val),
            Paragraph(
                f"<b>{format_metric_value(exp_val)}</b>  <font size='8' color='#5C5850'>({format_weight_percent(weights.get('experienceFit', 0))})</font>",
                styles["body"],
            ),
        ],
    ]
    metrics_subtable = Table(
        metrics_rows,
        colWidths=[CONTENT_WIDTH * 0.33, CONTENT_WIDTH * 0.24, CONTENT_WIDTH * 0.22],
    )
    metrics_subtable.setStyle(
        TableStyle(
            [
                ("SPAN", (0, 0), (1, 0)),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
                ("LEFTPADDING", (0, 0), (-1, -1), 2),
                ("RIGHTPADDING", (0, 0), (-1, -1), 2),
            ]
        )
    )

    overview_table = Table(
        [[gauge_drawing, metrics_subtable]],
        colWidths=[CONTENT_WIDTH * 0.21, CONTENT_WIDTH * 0.79],
    )
    overview_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), colors.white),
                ("BOX", (0, 0), (-1, -1), 0.8, COLOR_FOREST),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING", (0, 0), (-1, -1), 8),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    story.append(KeepTogether([overview_table]))
    story.append(Spacer(1, 6))

    # Effective weights & weighted vs raw note
    if not is_legacy and weights:
        w_skills = format_weight_percent(weights.get("skillsMatch", 0))
        w_sim = format_weight_percent(weights.get("textualSimilarity", 0))
        w_exp = format_weight_percent(weights.get("experienceFit", 0))
        story.append(
            Paragraph(
                f"<b>Effective Score Weights:</b> Skills Weight: {w_skills} · "
                f"Similarity Weight: {w_sim} · Experience Weight: {w_exp}. "
                "<i>(Note: Skills Match may weight required JD skills at 80% and preferred skills at 20%, "
                "which can differ from the raw matched-skill ratio.)</i>",
                styles["muted"],
            )
        )

    # Experience Evidence
    story.append(Paragraph("Experience Evidence &amp; Assessment", styles["section_heading"]))
    story.append(Paragraph(_xml_safe(exp_evidence), styles["body"]))

    # Matched & Missing Skills Section
    story.append(
        Paragraph(
            f"Skills Analysis ({len(matched_skills)} Matched · {len(missing_skills)} Missing · {total_jd_skills} Detected JD Skills)",
            styles["section_heading"],
        )
    )
    matched_text = ", ".join(matched_skills) if matched_skills else "None detected in curated taxonomy."
    missing_text = ", ".join(missing_skills) if missing_skills else "None detected."
    skills_tbl = Table(
        [
            [
                Paragraph(f"<b>Matched Skills ({len(matched_skills)})</b>", styles["sub_heading"]),
                Paragraph(f"<b>Missing JD Skills ({len(missing_skills)})</b>", styles["sub_heading"]),
            ],
            [
                Paragraph(_xml_safe(matched_text), styles["body"]),
                Paragraph(_xml_safe(missing_text), styles["body"]),
            ],
        ],
        colWidths=[CONTENT_WIDTH * 0.5, CONTENT_WIDTH * 0.5],
    )
    skills_tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), COLOR_SOFT_GREEN),
                ("BACKGROUND", (1, 0), (1, -1), COLOR_SOFT_ROSE),
                ("BOX", (0, 0), (-1, -1), 0.7, COLOR_BORDER),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, COLOR_BORDER),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    story.append(KeepTogether([skills_tbl]))
    story.append(Spacer(1, 6))

    # AI Recruiter Feedback
    story.append(
        Paragraph(
            f"AI Recruiter Feedback — {_xml_safe(feedback_source_label)}",
            styles["section_heading"],
        )
    )
    story.append(HRFlowable(width="100%", thickness=0.6, color=COLOR_BORDER, spaceAfter=5))
    feedback_text = str(analysis.get("feedback") or "")
    story.extend(_markdown_to_flowables(feedback_text, styles))
    story.append(Spacer(1, 6))

    # Legacy ML Classifier — Experimental Baseline
    model_pred = str(analysis.get("modelPrediction") or analysis.get("result") or "Unavailable")
    model_prob = analysis.get("modelProbability", analysis.get("confidence"))
    prob_str = format_metric_value(model_prob) if isinstance(model_prob, (int, float)) else "Unavailable"

    legacy_box = Table(
        [
            [Paragraph("<b>Legacy ML Classifier — Experimental Baseline</b>", styles["sub_heading"])],
            [
                Paragraph(
                    f"<b>Model-predicted class (historical training label):</b> {_xml_safe(model_pred)} · "
                    f"<b>Raw model probability:</b> {prob_str}. "
                    "This experimental Logistic Regression baseline was trained on a small dataset of 60 sample "
                    "resumes and its output is uncalibrated. It is kept strictly separate from JD compatibility "
                    "and does not constitute an employment decision.",
                    styles["muted"],
                )
            ],
        ],
        colWidths=[CONTENT_WIDTH],
    )
    legacy_box.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), COLOR_STONE),
                ("BOX", (0, 0), (-1, -1), 0.6, COLOR_BORDER),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    story.append(KeepTogether([legacy_box]))
    story.append(Spacer(1, 8))

    # Job Description Section
    story.append(Paragraph("Target Job Description", styles["section_heading"]))
    jd_text = str(analysis.get("jobDescription") or "No job description stored.")
    jd_paragraphs = [p.strip() for p in jd_text.replace("\r\n", "\n").split("\n") if p.strip()]
    if not jd_paragraphs:
        jd_paragraphs = ["No job description stored."]
    for para in jd_paragraphs:
        story.append(Paragraph(_xml_safe(para), styles["muted"]))
    story.append(Spacer(1, 8))

    # Methodology & Human-Review Disclaimer
    story.append(Paragraph("Methodology, Limitations &amp; Disclaimer", styles["section_heading"]))
    story.append(Paragraph(_xml_safe(METHODOLOGY_LIMITATIONS), styles["muted"]))
    disclaimer_box = Table(
        [[Paragraph(f"<b>{_xml_safe(HUMAN_REVIEW_NOTICE)}</b>", styles["body"])]],
        colWidths=[CONTENT_WIDTH],
    )
    disclaimer_box.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), COLOR_SOFT_GREEN),
                ("BOX", (0, 0), (-1, -1), 0.7, COLOR_FOREST),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
                ("LEFTPADDING", (0, 0), (-1, -1), 9),
                ("RIGHTPADDING", (0, 0), (-1, -1), 9),
            ]
        )
    )
    story.append(KeepTogether([disclaimer_box]))

    doc.build(
        story,
        canvasmaker=lambda *args, **kwargs: _NumberedReportCanvas(
            *args,
            report_title="Candidate Evaluation Report",
            file_label=file_name,
            **kwargs,
        ),
    )
    return buf.getvalue(), download_filename
