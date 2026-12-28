import {
  Document,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";

import type { CalculationResult } from "@/types/CalculationResult";
import type { FormValues } from "@/features/TechnicalDetails/TechnicalForm/technicalFormSchema";
import { FORM_FIELD_SECTIONS, formatFieldValue } from "./formFieldLabels";
import { AMSTERDAM_SANS_FONT_FAMILY, FALLBACK_FONT_FAMILY } from "./pdfFonts";
import { PdfLogo } from "./PdfLogo";
import {
  getStatusType,
  roundToWholeNumber,
} from "../ResultsCard/results.helpers";
import { staticResults } from "../results.static";
import {
  getTuinTekst,
  KOSTENINDICATIE_TOELICHTING,
  NOOIT_MOGELIJK_HEADING,
  NOOIT_MOGELIJK_INTRO,
  RESULTS_HEADING,
  RESULTS_INTRO,
  STATUS_LEGEND_LABELS,
} from "../results.texts";
import {
  WELCOME_INTRO_PARAGRAPHS,
  WELCOME_LET_OP,
  WELCOME_UITKOMST_HEADING,
  WELCOME_UITKOMST_PARAGRAPHS,
} from "@/components/WelcomeSection/welcomeTexts";
import { getFieldTooltip } from "@/features/TechnicalDetails/TechnicalForm/fieldTooltips";
import type { InlineSegment, TooltipContent } from "@/content/tooltipContent";

type Props = {
  /** Calculated results; the static "nooit mogelijk" results are added by the document itself. */
  results: CalculationResult[];
  formValues: Partial<FormValues> | undefined;
  /** Defaults to Amsterdam Sans; pass FALLBACK_FONT_FAMILY if it failed to load. */
  fontFamily?: string;
};

const STATUS_COLORS: Record<"success" | "warning" | "error", string> = {
  success: "#4caf50",
  warning: "#f5a623",
  error: "#e53935",
};

const mm = (value: number) => (value * 72) / 25.4;
const TEXT_LEFT = mm(31);
const TEXT_RIGHT = mm(29);

function createStyles(fontFamily: string) {
  // The standard PDF font "Helvetica" has no separate weight axis: bold
  // text needs the distinct "Helvetica-Bold" base font. Custom fonts like
  // Amsterdam Sans register their weights under one family name instead.
  const isStandardFont = fontFamily === FALLBACK_FONT_FAMILY;
  const bold = isStandardFont
    ? { fontFamily: "Helvetica-Bold" }
    : { fontFamily, fontWeight: "bold" as const };

  return StyleSheet.create({
    page: {
      paddingTop: mm(32),
      paddingBottom: mm(27),
      paddingLeft: TEXT_LEFT,
      paddingRight: TEXT_RIGHT,
      fontSize: 10,
      fontFamily,
      color: "#000000",
    },
    logo: { position: "absolute", top: mm(8), left: mm(12.5) },
    small: { fontSize: 8.5, lineHeight: "12pt" },
    versie: {
      position: "absolute",
      top: mm(11),
      left: mm(145),
      right: TEXT_RIGHT,
    },
    header: { position: "absolute" },
    headerAfzender: { left: TEXT_LEFT, right: mm(74) },
    headerVersie: { left: mm(145), right: mm(8) },
    title: {
      ...bold,
      fontSize: 21,
      lineHeight: "28pt",
      marginTop: mm(56 - 32),
      marginBottom: 28,
    },
    bold,
    sectionHeading: {
      ...bold,
      fontSize: 15,
      lineHeight: "20pt",
      marginBottom: 10,
    },
    introHeading: {
      ...bold,
      fontSize: 12,
      lineHeight: "16pt",
      marginTop: 14,
      marginBottom: 6,
    },
    paragraph: { lineHeight: "14pt", marginBottom: 8 },
    letOp: {
      borderLeftWidth: 2,
      borderLeftColor: "#ec0000",
      paddingLeft: 10,
      marginTop: 8,
    },
    // Ingevoerde gegevens
    tableHead: {
      ...bold,
      fontSize: 10.5,
      lineHeight: "14pt",
      paddingBottom: 3,
      borderBottomWidth: 0.75,
      borderBottomColor: "#000000",
    },
    field: {
      paddingTop: 5,
      paddingBottom: 5,
      borderBottomWidth: 0.5,
      borderBottomColor: "#d1d1d1",
    },
    fieldRow: { flexDirection: "row" },
    fieldLabel: {
      flex: 1,
      paddingRight: 12,
      fontSize: 9.5,
      lineHeight: "13pt",
    },
    fieldValue: {
      ...bold,
      width: 90,
      textAlign: "right",
      fontSize: 9.5,
      lineHeight: "13pt",
    },
    fieldNote: { paddingRight: 90 },
    note: { fontSize: 8, lineHeight: "10.5pt", color: "#5a5a5a", marginTop: 1 },
    noteHeading: {
      ...bold,
      fontSize: 8,
      lineHeight: "10.5pt",
      color: "#5a5a5a",
      marginTop: 2,
    },
    noteListItem: { flexDirection: "row", marginLeft: 6 },
    // Adviezen
    // Space below, not above: a card at the top of a page then starts at the top.
    card: { marginBottom: 40 },
    cardHeaderRow: {
      flexDirection: "row",
      // A long title wraps; the status stays on its first line.
      alignItems: "flex-start",
      borderBottomWidth: 0.75,
      borderBottomColor: "#000000",
      paddingBottom: 5,
      marginBottom: 8,
    },
    cardTitle: {
      ...bold,
      flex: 1,
      fontSize: 12,
      lineHeight: "16pt",
      paddingRight: 12,
    },
    cardStatus: { fontSize: 8.5, lineHeight: "12pt", marginTop: 2.5 },
    statusBullet: {
      width: 7,
      height: 7,
      borderRadius: 3.5,
      marginRight: 5,
      marginTop: 5,
    },
    detailHeading: {
      ...bold,
      lineHeight: "14pt",
      marginTop: 4,
      marginBottom: 2,
    },
    reasons: {
      backgroundColor: "#f5f5f5",
      paddingHorizontal: 10,
      paddingTop: 4,
      paddingBottom: 5,
      marginBottom: 10,
    },
    spaceRow: {
      flexDirection: "row",
      borderBottomWidth: 0.5,
      borderBottomColor: "#d1d1d1",
      paddingVertical: 3,
    },
    spaceTable: { marginBottom: 8 },
    listItem: { flexDirection: "row", marginBottom: 3 },
    listItemBullet: { marginRight: 7, lineHeight: "14pt" },
    listItemText: { flex: 1, lineHeight: "14pt" },
    link: { color: "#004699", textDecoration: "underline" },
    paginacijfer: {
      position: "absolute",
      top: mm(282) - 10.5,
      left: TEXT_LEFT,
      right: TEXT_RIGHT,
      textAlign: "right",
    },
  });
}

type Styles = ReturnType<typeof createStyles>;

function InlineSegments({
  segments,
  styles,
}: {
  segments: InlineSegment[];
  styles: Styles;
}) {
  return (
    <>
      {segments.map((segment, index) =>
        typeof segment === "string" ? (
          segment
        ) : (
          <Link key={index} src={segment.href} style={styles.link}>
            {segment.text}
          </Link>
        ),
      )}
    </>
  );
}

/** PDF counterpart of the website's TooltipBlocks ("info knop" texts). */
function TooltipNote({
  content,
  styles,
}: {
  content: TooltipContent;
  styles: Styles;
}) {
  return (
    <View>
      {content.map((block, index) => {
        switch (block.type) {
          case "heading":
            return (
              <Text key={index} style={styles.noteHeading}>
                {block.text}
              </Text>
            );
          case "paragraph":
            return (
              <Text key={index} style={styles.note}>
                <InlineSegments segments={block.content} styles={styles} />
              </Text>
            );
          case "list":
            return (
              <View key={index}>
                {block.items.map((item, itemIndex) => (
                  <View key={itemIndex} style={styles.noteListItem}>
                    <Text style={[styles.note, { marginRight: 5 }]}>•</Text>
                    <Text style={[styles.note, { flex: 1 }]}>
                      <InlineSegments segments={item} styles={styles} />
                    </Text>
                  </View>
                ))}
              </View>
            );
        }
      })}
    </View>
  );
}

function IntroSection({ styles }: { styles: Styles }) {
  return (
    <View>
      {WELCOME_INTRO_PARAGRAPHS.map((text) => (
        <Text key={text} style={styles.paragraph}>
          {text}
        </Text>
      ))}
      <Text style={styles.introHeading} minPresenceAhead={40}>
        {WELCOME_UITKOMST_HEADING}
      </Text>
      {WELCOME_UITKOMST_PARAGRAPHS.map((text) => (
        <Text key={text} style={styles.paragraph}>
          {text}
        </Text>
      ))}
      <View style={styles.letOp}>
        <Text style={{ lineHeight: "14pt" }}>
          <Text style={styles.bold}>{WELCOME_LET_OP.label}</Text>{" "}
          {WELCOME_LET_OP.text}
        </Text>
      </View>
    </View>
  );
}

function FormFieldsSection({
  formValues,
  styles,
}: {
  formValues: Partial<FormValues> | undefined;
  styles: Styles;
}) {
  return (
    <View break>
      <Text style={styles.sectionHeading}>Ingevoerde gegevens</Text>
      {FORM_FIELD_SECTIONS.map((section, sectionIndex) => {
        const rows = section.fields.map((field) => {
          const tooltip = getFieldTooltip(field.key);
          return (
            <View key={String(field.key)} style={styles.field} wrap={false}>
              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>{field.label}</Text>
                <Text style={styles.fieldValue}>
                  {formatFieldValue(formValues?.[field.key], field.format)}
                </Text>
              </View>
              {tooltip && (
                <View style={styles.fieldNote}>
                  <TooltipNote content={tooltip} styles={styles} />
                </View>
              )}
            </View>
          );
        });
        return (
          <View
            key={section.title}
            style={{ marginTop: sectionIndex ? 20 : 0 }}
          >
            {/* The heading stays with its first row. */}
            <View wrap={false}>
              <Text style={styles.tableHead}>{section.title}</Text>
              {rows[0]}
            </View>
            {rows.slice(1)}
          </View>
        );
      })}
    </View>
  );
}

function ResultCard({
  result,
  styles,
  style,
}: {
  result: CalculationResult;
  styles: Styles;
  style?: { marginBottom: number };
}) {
  const statusType = getStatusType(result.is_mogelijk, result.score);
  const isDynamicResult = (result.score ?? 0) > 0;
  const showCosts =
    result.kosten_per_woning_per_jaar_laag > 0 &&
    result.kosten_per_woning_per_jaar_hoog > 0;
  const tuinTekst = getTuinTekst(result);

  return (
    <View style={[styles.card, style ?? {}]} wrap>
      {/* The heading stays with the text under it. */}
      <View wrap={false}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>{result.naam}</Text>
          <View
            style={[
              styles.statusBullet,
              { backgroundColor: STATUS_COLORS[statusType] },
            ]}
          />
          <Text style={styles.cardStatus}>
            {STATUS_LEGEND_LABELS[statusType]}
          </Text>
        </View>

        {isDynamicResult && result.redenen_niet_mogelijk?.length > 0 && (
          <View style={styles.reasons} wrap={false}>
            <Text style={styles.detailHeading}>
              Deze techniek is niet mogelijk vanwege:
            </Text>
            {result.redenen_niet_mogelijk.map((reden) => (
              <View key={reden} style={styles.listItem}>
                <Text style={styles.listItemBullet}>•</Text>
                <Text style={styles.listItemText}>{reden}</Text>
              </View>
            ))}
          </View>
        )}

        <Text style={styles.paragraph}>{result.beschrijving}</Text>
      </View>

      {isDynamicResult && (
        <>
          {tuinTekst && <Text style={styles.paragraph}>{tuinTekst}</Text>}

          {result.omgevingsvergunning && (
            <Text style={styles.paragraph}>{result.omgevingsvergunning}</Text>
          )}

          {/* {result.warmteprogramma_tekst && (
            <>
              <Text style={styles.detailHeading}>Transitievisie warmte</Text>
              <Text style={styles.paragraph}>
                {result.warmteprogramma_tekst}
              </Text>
            </>
          )} */}

          {showCosts && (
            <View wrap={false}>
              <Text style={styles.detailHeading}>Kostenindicatie</Text>
              <Text style={styles.paragraph}>
                Tussen de €{" "}
                {roundToWholeNumber(result.kosten_per_woning_per_jaar_laag)} en
                de €{" "}
                {roundToWholeNumber(result.kosten_per_woning_per_jaar_hoog)} per
                woning per jaar. {KOSTENINDICATIE_TOELICHTING}
              </Text>
            </View>
          )}

          {result.ruimtevraag && (
            <View wrap={false}>
              <Text style={styles.detailHeading}>Verwachte ruimtevraag</Text>
              <View style={styles.spaceTable}>
                {[
                  [
                    "Installatieruimte in woning",
                    result.ruimtevraag.installatieruimte_in_woning,
                  ],
                  [
                    "Installatieruimte in gebouw",
                    result.ruimtevraag.installatieruimte_in_gebouw,
                  ],
                ].map(([label, value]) => (
                  <View key={label} style={styles.spaceRow}>
                    <Text style={styles.fieldLabel}>{label}</Text>
                    <Text style={styles.fieldValue}>{value} m²</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {result.beschrijving_url && (
            <View wrap={false}>
              <Text style={styles.detailHeading}>
                Meer informatie en vervolgstappen
              </Text>
              <Link
                style={[styles.paragraph, styles.link]}
                src={result.beschrijving_url}
              >
                {result.beschrijving_url_title || result.beschrijving_url}
              </Link>
            </View>
          )}

          {result.redenen_score?.length > 0 && (
            <View wrap={false}>
              <Text style={styles.detailHeading}>
                Eigenschappen ten opzichte van de andere technieken
              </Text>
              {result.redenen_score.map((reden) => (
                <View key={reden} style={styles.listItem}>
                  <Text style={styles.listItemBullet}>•</Text>
                  <Text style={styles.listItemText}>{reden}</Text>
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}

export function ResultsPdfDocument({
  results,
  formValues,
  fontFamily = AMSTERDAM_SANS_FONT_FAMILY,
}: Props) {
  const styles = createStyles(fontFamily);
  const generatedOn = new Date().toLocaleDateString("nl-NL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <Document title="Keuzewijzer Aardgasvrij - Resultaten">
      <Page size="A4" style={styles.page} wrap>
        <View style={styles.logo}>
          <PdfLogo height={119} />
        </View>
        <View style={[styles.versie, styles.small]}>
          <Text>Gegenereerd op</Text>
          <Text>{generatedOn}</Text>
        </View>
        <Text style={styles.title}>{RESULTS_HEADING}</Text>

        <IntroSection styles={styles} />

        <FormFieldsSection formValues={formValues} styles={styles} />

        <Text style={styles.sectionHeading} break>
          Adviezen
        </Text>
        <Text style={[styles.paragraph, { marginBottom: 24 }]}>
          {RESULTS_INTRO}
        </Text>
        {results.map((result, index) => (
          <ResultCard
            key={`${result.naam}-${index}`}
            result={result}
            styles={styles}
          />
        ))}

        {/* The heading and intro stay with the first system. Its margin is on
            the group, so that it doesn't count for whether the group fits. */}
        <View style={styles.card} wrap={false}>
          <Text style={styles.sectionHeading}>{NOOIT_MOGELIJK_HEADING}</Text>
          <Text style={[styles.paragraph, { marginBottom: 24 }]}>
            {NOOIT_MOGELIJK_INTRO}
          </Text>
          <ResultCard
            result={staticResults[0]}
            styles={styles}
            style={{ marginBottom: 0 }}
          />
        </View>
        {staticResults.slice(1).map((result) => (
          <ResultCard key={result.naam} result={result} styles={styles} />
        ))}

        {(
          [
            [0, styles.headerAfzender, "Gemeente Amsterdam"],
            [1, styles.headerAfzender, RESULTS_HEADING],
            [0, styles.headerVersie, "Gegenereerd op"],
            [1, styles.headerVersie, generatedOn],
          ] as const
        ).map(([line, column, text]) => (
          <Text
            key={text}
            fixed
            style={[
              styles.small,
              styles.header,
              column,
              { top: mm(11) + line * 12 },
            ]}
            render={({ pageNumber }) => (pageNumber > 1 ? text : "")}
          />
        ))}
        <Text
          style={styles.paginacijfer}
          fixed
          render={({ pageNumber, totalPages }) =>
            `Pagina ${pageNumber} van ${totalPages}`
          }
        />
      </Page>
    </Document>
  );
}

export default ResultsPdfDocument;
