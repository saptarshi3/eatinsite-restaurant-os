import { useState } from 'react';
import { BellRing, Plus, Sparkles, Utensils } from 'lucide-react';
import { CollapsibleHeader } from '@/features/qr-ordering/components/layout/CollapsibleHeader';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { Chip } from '@/features/qr-ordering/components/ui/Chip';
import { EmptyState } from '@/features/qr-ordering/components/ui/EmptyState';
import { ErrorState } from '@/features/qr-ordering/components/ui/ErrorState';
import { ImageWithPlaceholder } from '@/features/qr-ordering/components/ui/ImageWithPlaceholder';
import { Sheet } from '@/features/qr-ordering/components/ui/Sheet';
import {
  ListRowSkeleton,
  MenuCardSkeleton,
  ReceiptSkeleton,
  Skeleton,
} from '@/features/qr-ordering/components/ui/Skeleton';
import { StatusBadge } from '@/features/qr-ordering/components/ui/StatusBadge';
import { Stepper } from '@/features/qr-ordering/components/ui/Stepper';
import { VegNonVegMark } from '@/features/qr-ordering/components/ui/VegNonVegMark';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';
import type { OrderStatus, ServiceRequestStatus, SessionStatus } from '@/features/qr-ordering/types/api';

type ScreenPreviewMode = 'populated' | 'loading' | 'empty' | 'error';

const ORDER_STATUSES: OrderStatus[] = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'SERVED'];
const SERVICE_STATUSES: ServiceRequestStatus[] = ['SENT', 'ACKNOWLEDGED', 'RESOLVED'];
const SESSION_STATUSES: SessionStatus[] = [
  'BROWSING',
  'OCCUPIED',
  'PAYMENT_PENDING',
  'NEEDS_CLEANING',
  'CLOSED',
];

const PLACEHOLDER_ITEMS = [
  {
    id: 'placeholder-a',
    name: 'Placeholder Item A',
    description: 'Generic descriptive copy for layout and contrast verification.',
    dietary: 'VEG' as const,
    priceLabel: '--',
    quantity: 1,
  },
  {
    id: 'placeholder-b',
    name: 'Placeholder Item B',
    description: 'Secondary placeholder line item with zero hardcoded menu data.',
    dietary: 'NON_VEG' as const,
    priceLabel: '0',
    quantity: 0,
  },
];

export function DesignPreviewPage() {
  const [qty, setQty] = useState(1);
  const [qtyZeroMin, setQtyZeroMin] = useState(2);
  const [selectedChip, setSelectedChip] = useState('category-a');
  const [previewSheetOpen, setPreviewSheetOpen] = useState(false);
  const [screenMode, setScreenMode] = useState<ScreenPreviewMode>('populated');

  const openSheet = useUiStore((s) => s.openSheet);
  const addToast = useUiStore((s) => s.addToast);
  const themeMode = useSessionStore((s) => s.themeMode);
  const setThemeMode = useSessionStore((s) => s.setThemeMode);

  return (
    <div className="space-y-8 pb-16">
      <CollapsibleHeader
        title="Design System"
        eyebrow="Dev-Only Preview (/__preview)"
        subtitle={`Active theme: ${themeMode}`}
        rightSlot={
          <Button size="sm" variant="secondary" onClick={() => openSheet('settings')}>
            Settings
          </Button>
        }
      />

      {/* 1. Theme & Toasts */}
      <section aria-label="Theme and toast previews" className="space-y-3 px-5">
        <h2 className="font-qr-display text-17 font-semibold text-qr-ink-primary">Theme &amp; Toasts</h2>
        <div className="flex flex-wrap gap-2">
          {(['system', 'light', 'dark'] as const).map((mode) => (
            <Button
              key={mode}
              size="sm"
              variant={themeMode === mode ? 'primary' : 'secondary'}
              onClick={() => setThemeMode(mode)}
            >
              {mode[0]!.toUpperCase() + mode.slice(1)}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => addToast({ title: 'Default notice', variant: 'default' })}
          >
            Default Toast
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              addToast({
                title: 'Success notice',
                description: 'With optional Undo action',
                variant: 'success',
                actionLabel: 'Undo',
                onAction: () => {},
              })
            }
          >
            Success + Undo
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => addToast({ title: 'Warning notice', variant: 'warning' })}
          >
            Warning Toast
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => addToast({ title: 'Error notice', variant: 'danger' })}
          >
            Danger Toast
          </Button>
        </div>
      </section>

      {/* 2. Buttons & Sheet */}
      <section aria-label="Button and sheet previews" className="space-y-3 px-5">
        <h2 className="font-qr-display text-17 font-semibold text-qr-ink-primary">
          Buttons &amp; Bottom Sheet
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm">Primary</Button>
          <Button size="sm" variant="secondary">
            Secondary
          </Button>
          <Button size="sm" variant="outline">
            Outline
          </Button>
          <Button size="sm" variant="ghost">
            Ghost
          </Button>
          <Button size="sm" variant="danger">
            Danger
          </Button>
          <Button size="sm" loading>
            Loading
          </Button>
          <Button size="sm" disabled>
            Disabled
          </Button>
          <Button size="icon" variant="secondary" aria-label="Add placeholder">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="md" onClick={() => setPreviewSheetOpen(true)}>
            Open Preview Sheet
          </Button>
          <Button size="lg" variant="secondary" leftIcon={<BellRing className="h-4 w-4" />}>
            Large CTA
          </Button>
        </div>
      </section>

      {/* 3. Chips, Steppers & Dietary Marks */}
      <section aria-label="Chips, steppers, and dietary marks" className="space-y-3 px-5">
        <h2 className="font-qr-display text-17 font-semibold text-qr-ink-primary">
          Chips, Steppers &amp; Dietary Marks
        </h2>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'category-a', label: 'Placeholder Category A', count: 4 },
            { id: 'category-b', label: 'Placeholder Category B', count: 2 },
            { id: 'category-c', label: 'Featured', icon: <Sparkles className="h-3.5 w-3.5" /> },
          ].map((chip) => (
            <Chip
              key={chip.id}
              pill
              icon={chip.icon}
              count={chip.count}
              selected={selectedChip === chip.id}
              onClick={() => setSelectedChip(chip.id)}
            >
              {chip.label}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Stepper value={qty} min={1} onChange={setQty} ariaLabelPrefix="Placeholder A" />
          <Stepper
            value={qtyZeroMin}
            min={0}
            showTrashAtMin
            onChange={setQtyZeroMin}
            ariaLabelPrefix="Placeholder B"
          />
          <Stepper value={1} onChange={() => {}} disabled ariaLabelPrefix="Disabled stepper" />
        </div>
        <div className="flex flex-wrap items-center gap-4 pt-1">
          <VegNonVegMark dietary="VEG" showLabel size="md" />
          <VegNonVegMark dietary="VEGAN" showLabel size="md" />
          <VegNonVegMark dietary="NON_VEG" showLabel size="md" />
          <VegNonVegMark dietary="EGG" showLabel size="md" />
        </div>
      </section>

      {/* 4. Status Badges */}
      <section aria-label="Status badges" className="space-y-3 px-5">
        <h2 className="font-qr-display text-17 font-semibold text-qr-ink-primary">Status Badges</h2>
        <div className="space-y-2">
          <p className="text-12 font-medium uppercase tracking-[0.06em] text-qr-ink-muted">
            Order Status
          </p>
          <div className="flex flex-wrap gap-2">
            {ORDER_STATUSES.map((status) => (
              <StatusBadge key={status} status={status} />
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-12 font-medium uppercase tracking-[0.06em] text-qr-ink-muted">
            Service Request Status
          </p>
          <div className="flex flex-wrap gap-2">
            {SERVICE_STATUSES.map((status) => (
              <StatusBadge key={status} status={status} />
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-12 font-medium uppercase tracking-[0.06em] text-qr-ink-muted">
            Session Status
          </p>
          <div className="flex flex-wrap gap-2">
            {SESSION_STATUSES.map((status) => (
              <StatusBadge key={status} status={status} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Images & Skeletons */}
      <section aria-label="Images and skeleton previews" className="space-y-3 px-5">
        <h2 className="font-qr-display text-17 font-semibold text-qr-ink-primary">
          Image Placeholders &amp; Skeletons
        </h2>
        <div className="grid grid-cols-3 gap-3">
          <ImageWithPlaceholder
            alt="Square placeholder"
            aspectRatio="square"
            className="rounded-qr-card"
          />
          <ImageWithPlaceholder
            alt="Four by three placeholder"
            aspectRatio="4/3"
            className="rounded-qr-card"
          />
          <ImageWithPlaceholder
            alt="Sixteen by nine placeholder"
            aspectRatio="16/9"
            className="rounded-qr-card"
          />
        </div>
        <MenuCardSkeleton />
        <ListRowSkeleton />
        <ReceiptSkeleton />
      </section>

      {/* 6. Empty & Error States */}
      <section aria-label="Empty and error state previews" className="space-y-3 px-5">
        <h2 className="font-qr-display text-17 font-semibold text-qr-ink-primary">
          Empty &amp; Error States
        </h2>
        <EmptyState
          icon={<Utensils className="h-5 w-5" />}
          title="Placeholder empty state"
          description="Generic layout preview with zero hardcoded dishes or prices."
          actionLabel="Primary Action"
          onAction={() => addToast({ title: 'Primary empty-state action' })}
          secondaryActionLabel="Secondary"
          onSecondaryAction={() => addToast({ title: 'Secondary empty-state action' })}
        />
        <ErrorState
          title="Placeholder error state"
          message="Simulated recoverable request failure preview."
          onRetry={() => addToast({ title: 'Retry triggered', variant: 'default' })}
        />
      </section>

      {/* 7. Screen State Previews */}
      <section aria-label="Screen state switcher" className="space-y-3 px-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-qr-display text-17 font-semibold text-qr-ink-primary">
            Screen State Previews
          </h2>
          <span className="text-12 text-qr-ink-muted">Placeholder props only</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['populated', 'loading', 'empty', 'error'] as const).map((mode) => (
            <Chip
              key={mode}
              pill
              selected={screenMode === mode}
              onClick={() => setScreenMode(mode)}
            >
              {mode[0]!.toUpperCase() + mode.slice(1)}
            </Chip>
          ))}
        </div>

        {screenMode === 'loading' && (
          <div className="space-y-3 rounded-qr-card border border-qr-hairline bg-qr-canvas p-4">
            <Skeleton className="h-5 w-40" />
            <MenuCardSkeleton />
            <ListRowSkeleton />
          </div>
        )}

        {screenMode === 'empty' && (
          <EmptyState
            icon={<Utensils className="h-5 w-5" />}
            title="Placeholder screen empty"
            description="Displayed when the backend returns zero items for this screen."
            actionLabel="Refresh"
            onAction={() => setScreenMode('populated')}
          />
        )}

        {screenMode === 'error' && (
          <ErrorState
            title="Placeholder screen error"
            message="Displayed when an API query fails and supports retry."
            onRetry={() => setScreenMode('populated')}
          />
        )}

        {screenMode === 'populated' && (
          <div className="space-y-3 rounded-qr-card border border-qr-hairline bg-qr-surface p-4 shadow-qr-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-12 font-medium uppercase tracking-[0.06em] text-qr-ink-muted">
                  Placeholder Table
                </p>
                <h3 className="font-qr-display text-17 font-semibold text-qr-ink-primary">
                  Placeholder Category
                </h3>
              </div>
              <StatusBadge status="OCCUPIED" />
            </div>

            <div className="space-y-2.5">
              {PLACEHOLDER_ITEMS.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 rounded-qr-control border border-qr-hairline bg-qr-canvas p-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <VegNonVegMark dietary={entry.dietary} />
                      <p className="truncate font-qr-display text-15 font-semibold text-qr-ink-primary">
                        {entry.name}
                      </p>
                    </div>
                    <p className="line-clamp-1 text-12 text-qr-ink-secondary">{entry.description}</p>
                    <p className="tabular-nums text-13 font-semibold text-qr-ink-primary">
                      {entry.priceLabel}
                    </p>
                  </div>
                  <ImageWithPlaceholder
                    alt={entry.name}
                    aspectRatio="square"
                    className="h-14 w-14 shrink-0 rounded-qr-control"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <Sheet
        open={previewSheetOpen}
        onOpenChange={setPreviewSheetOpen}
        title="Placeholder Sheet"
        description="Radix Dialog + Framer Motion velocity drag-to-dismiss preview."
      >
        <div className="space-y-4 pt-1">
          <p className="text-13 leading-relaxed text-qr-ink-secondary">
            Drag the handle downward or tap Close to verify rubber-band dismissal and safe-area
            padding.
          </p>
          <Button fullWidth onClick={() => setPreviewSheetOpen(false)}>
            Dismiss Sheet
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

export default DesignPreviewPage;
