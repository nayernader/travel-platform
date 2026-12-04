import { Injectable, NotFoundException } from '@nestjs/common';
import { isValidObjectId } from 'mongoose';
import PDFDocument from 'pdfkit';
import { ItinerariesService } from './itineraries.service';
import { ItinerarySharingService } from './itinerary-sharing.service';
import { ItineraryBudgetSummaryService } from './itinerary-budget-summary.service';
import { ItineraryDocument } from './schemas/itinerary.schema';
import { toItineraryView } from './itinerary.view';
import { UserDocument } from '../users/schemas/user.schema';
import { ReferenceDataService } from '../reference-data/reference-data.service';
import { sameId } from '../common/utils/ownership';

// Same colors as the website (frontend globals.css)
const CREAM = '#f7f3ec';
const INK = '#171a18';
const MUTED = '#5f6b62';
const BRONZE = '#b8894f';
const BRONZE_DARK = '#9c6f3a';
const SAND = '#d9bd92';

const LEFT = 50;
const WIDTH = 495; // A4 width minus the two margins

const CATEGORY_LABELS: Record<string, string> = {
  food: 'Food',
  accommodation: 'Accommodation',
  transport: 'In-city transport',
  activities: 'Activities',
  intercityTransport: 'Intercity transport',
};

const money = (amount: number, currency: string) => `${amount.toFixed(2)} ${currency}`;

const niceDate = (value: string | Date) =>
  new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

@Injectable()
export class ItineraryPdfService {
  constructor(
    private readonly its: ItinerariesService,
    private readonly sharing: ItinerarySharingService,
    private readonly budgets: ItineraryBudgetSummaryService,
    private readonly ref: ReferenceDataService,
  ) {}

  /**
   * ITN-28 access rule. The owner can always export (even private or hidden).
   * Anyone else only gets public, non-hidden itineraries whose owner is active (404 otherwise).
   */
  private async loadAllowed(user: UserDocument, id: string): Promise<ItineraryDocument> {
    if (!isValidObjectId(id)) throw new NotFoundException('Itinerary not found');
    const own = await this.its.model.findById(id);
    if (own && sameId(own.user, user.id)) return own;
    return (await this.sharing.findPublic(id)).it;
  }

  /** ITN-28: the itinerary plan plus its budget summary, as a PDF. */
  async build(user: UserDocument, id: string): Promise<{ fileName: string; pdf: Buffer }> {
    const it = await this.loadAllowed(user, id);
    const view = toItineraryView(it);
    const budget = await this.budgets.summaryFor(user, it); // in the viewer's preferred currency (ITN-18)

    const [cities, countries] = await Promise.all([this.ref.listCities(), this.ref.listCountries()]);
    const cityName = new Map(cities.map((c) => [String(c._id), c.name]));
    const countryName = new Map(countries.map((c) => [String(c._id), c.name]));

    const doc = new PDFDocument({ size: 'A4', margin: LEFT });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    const done = new Promise<Buffer>((resolve) => doc.on('end', () => resolve(Buffer.concat(chunks))));

    // cream background on every page
    const paintPage = () => {
      doc.save();
      doc.rect(0, 0, doc.page.width, doc.page.height).fill(CREAM);
      doc.restore();
      doc.fillColor(INK);
    };
    paintPage();
    doc.on('pageAdded', paintPage);

    // start a new page if the next block does not fit
    const ensureSpace = (height: number) => {
      if (doc.y + height > doc.page.height - LEFT) doc.addPage();
    };

    const rule = (color: string, thickness = 0.7) => {
      doc.moveTo(LEFT, doc.y).lineTo(LEFT + WIDTH, doc.y).lineWidth(thickness).strokeColor(color).stroke();
      doc.y += 10;
    };

    // a label on the left and an amount on the right, on the same line
    const row = (label: string, amount: string, font = 'Helvetica', size = 10) => {
      doc.font(font).fontSize(size);
      ensureSpace(size + 8);
      const y = doc.y;
      doc.fillColor(INK).text(amount, LEFT, y, { width: WIDTH, align: 'right' });
      doc.text(label, LEFT, y, { width: WIDTH - 130 });
      doc.y += 3;
    };

    // header
    doc.font('Helvetica').fontSize(11).fillColor(BRONZE_DARK).text('Travel itinerary', LEFT, 55);
    doc.font('Times-Roman').fontSize(28).fillColor(INK).text(it.title, LEFT, doc.y + 4, { width: WIDTH });
    const dayWord = view.days.length === 1 ? 'day' : 'days';
    doc
      .font('Helvetica')
      .fontSize(11)
      .fillColor(MUTED)
      .text(`${niceDate(it.startDate)}  ·  ${view.days.length} ${dayWord}`, LEFT, doc.y + 4);
    doc.text(it.countries.map((c) => countryName.get(c) ?? c).join(', '), LEFT, doc.y, { width: WIDTH });
    doc.y += 14;
    rule(BRONZE, 1);

    // plan
    for (const d of view.days) {
      ensureSpace(70);
      doc.y += 4;
      const y = doc.y;
      doc.font('Helvetica').fontSize(10).fillColor(MUTED).text(niceDate(d.date), LEFT, y + 4, { width: WIDTH, align: 'right' });
      doc
        .font('Times-Roman')
        .fontSize(15)
        .fillColor(INK)
        .text(`Day ${d.dayNumber}, ${cityName.get(d.city) ?? d.city}`, LEFT, y, { width: WIDTH - 100 });
      doc.y += 5;

      if (d.notes) {
        doc.font('Helvetica-Oblique').fontSize(9).fillColor(MUTED).text(d.notes, LEFT, doc.y, { width: WIDTH });
        doc.y += 4;
      }

      for (const a of d.activities) {
        doc.font('Helvetica').fontSize(10);
        ensureSpace(doc.heightOfString(a.name, { width: 300 }) + 6);
        const top = doc.y;
        if (a.time) doc.fillColor(BRONZE_DARK).text(a.time, LEFT, top, { width: 40 });
        if (a.cost) doc.fillColor(INK).text(money(a.cost, a.costCurrency), LEFT, top, { width: WIDTH, align: 'right' });
        doc.fillColor(INK).text(a.name, LEFT + 45, top, { width: 300 });
        if (a.description) {
          doc.fontSize(9).fillColor(MUTED).text(a.description, LEFT + 45, doc.y + 1, { width: 340 });
        }
        doc.y += 4;
      }

      doc.y += 6;
      rule(SAND);
    }

    // budget (ITN-14, ITN-18)
    ensureSpace(120);
    doc.y += 8;
    doc.font('Times-Roman').fontSize(18).fillColor(INK).text('Budget', LEFT, doc.y);
    doc.y += 8;

    for (const [key, value] of Object.entries(budget.byCategory)) {
      if (value > 0) row(CATEGORY_LABELS[key] ?? key, money(value, budget.currency));
    }
    ensureSpace(40);
    doc.y += 4;
    rule(INK, 1.5);
    row('Total', money(budget.total, budget.currency), 'Helvetica-Bold', 12);

    const daysWithCost = budget.byDay.filter((d) => d.total > 0);
    if (daysWithCost.length) {
      ensureSpace(60);
      doc.y += 12;
      doc.font('Times-Roman').fontSize(13).fillColor(INK).text('By day', LEFT, doc.y);
      doc.y += 6;
      for (const d of daysWithCost) {
        row(`Day ${d.dayNumber}, ${cityName.get(d.city) ?? d.city}`, money(d.total, budget.currency));
      }
    }

    if (budget.rateDate) {
      doc.y += 10;
      doc.font('Helvetica').fontSize(8).fillColor(MUTED).text(`Exchange rates of ${niceDate(budget.rateDate)}`, LEFT, doc.y);
    }

    doc.end();
    return { fileName: `itinerary-${it.id}.pdf`, pdf: await done };
  }
}