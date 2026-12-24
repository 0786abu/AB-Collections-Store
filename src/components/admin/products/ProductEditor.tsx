'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LuPlus, LuX, LuArrowRight, LuPackage } from 'react-icons/lu';
import toast from 'react-hot-toast';
import { useAdminDispatch, useAdminSelector } from '@/redux/admin/hooks';
import { GetProduct, SaveProduct } from '@/redux/admin/actions/adminActions';
import type { AdminProduct } from '../lib/types';
import { availableStock, reservedStock, salePercent, slugify } from '../lib/utils';
import PageHeader from '../ui/PageHeader';
import Button from '../ui/Button';
import Panel, { panelTitle } from '../ui/Panel';
import Tabs from '../ui/Tabs';
import { Field, Select, Textarea } from '../ui/Fields';
import { Badge } from '../ui/Badge';
import EmptyState from '../ui/EmptyState';
import ProductThumb from '../ui/ProductThumb';
import ProductGalleryEditor from './ProductGalleryEditor';
import ProductPreview from './ProductPreview';
const tabs = [
  'Basic information',
  'Images',
  'Pricing',
  'Specifications',
  'Inventory',
  'Recommendations',
] as const;
export default function ProductEditor({ id }: { id?: string }) {
  const dispatch = useAdminDispatch();
  const [loaded, setLoaded] = useState(!id);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoaded(false);
    void dispatch(GetProduct(id)).then((success) => {
      if (active) {
        setFailed(!success);
        setLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, [id, dispatch]);
  if (!loaded) return <p role="status">Loading product…</p>;
  if (failed)
    return (
      <EmptyState
        title="Product could not be loaded."
        text="Return to the product list and try again."
      />
    );
  return <ProductEditorForm key={id || 'new'} id={id} />;
}
function ProductEditorForm({ id }: { id?: string }) {
  const state = useAdminSelector((s) => s.admin);
  const dispatch = useAdminDispatch();
  const router = useRouter();
  const source = state.products.find((p) => p.id === id);
  const blank: AdminProduct = {
    id: '',
    name: '',
    shortName: '',
    slug: '',
    sku: `AB-NEW-${String(state.products.length + 1).padStart(4, '0')}`,
    brand: state.brands.find((item) => item.active)?.name ?? '',
    category: (state.categories[0]?.name ?? '') as AdminProduct['category'],
    price: 0,
    images: ['', '', '', '', ''],
    description: '',
    tags: [],
    specs: {},
    condition: 'New',
    stock: 0,
    bundleEligible: true,
    newArrival: true,
    bestSeller: false,
    premium: false,
    publication: 'Draft',
    createdAt: '',
    lowStock: 10,
  };
  const [form, setForm] = useState<AdminProduct>(() => (source ? structuredClone(source) : blank));
  const [tab, setTab] = useState<(typeof tabs)[number]>('Basic information');
  const [tag, setTag] = useState('');
  const [spec, setSpec] = useState('');
  const [specValue, setSpecValue] = useState('');
  const imageFiles = useRef(new Map<string, File>());
  useEffect(() => {
    const files = imageFiles.current;
    return () => {
      for (const url of files.keys()) URL.revokeObjectURL(url);
    };
  }, []);
  function handleImageFiles(files: File[], slot: number) {
    const images = [...form.images] as AdminProduct['images'];
    files.forEach((file, index) => {
      const url = URL.createObjectURL(file);
      imageFiles.current.set(url, file);
      images[slot + index] = url;
    });
    change({ images });
  }
  const change = (patch: Partial<AdminProduct>) => setForm((p) => ({ ...p, ...patch }));
  const save = async (publication: AdminProduct['publication']) => {
    const p = {
      ...form,
      id: form.id,
      createdAt: form.createdAt || new Date().toISOString(),
      publication,
    };
    if (await dispatch(SaveProduct(p, imageFiles.current))) router.push('/admin/products');
  };
  if (id && !source)
    return (
      <>
        <PageHeader
          title="Product not found."
          section="Products"
          actions={<Button href="/admin/products">Back to products</Button>}
        />
        <EmptyState />
      </>
    );
  const pair = state.partners.find((pair) => pair.productId === id);
  const partner = state.products.find((p) => p.id === pair?.partnerId);
  return (
    <>
      {state.error && (
        <p role="alert" className="mb-4 text-red-700">
          {state.error}
        </p>
      )}
      <PageHeader
        title={id ? 'Every detail, considered.' : 'Add a new essential.'}
        subtitle="Every detail, thoughtfully presented."
        section={id ? 'Edit product' : 'Add product'}
        actions={
          <>
            <Button href="/admin/products" variant="quiet">
              Cancel
            </Button>
            <Button loading={state.pending.product} onClick={() => save('Draft')}>
              Save draft
            </Button>
            <Button
              variant="gold"
              loading={state.pending.product}
              onClick={() => save('Published')}
            >
              Publish product
            </Button>
          </>
        }
      />
      <div className="mb-5">
        <Tabs items={tabs} value={tab} onChange={setTab} />
      </div>
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          {tab === 'Basic information' && (
            <Panel>
              <h2 className={`${panelTitle} `}>Product details</h2>
              <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                <Field
                  label="Product name"
                  required
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    change({
                      name,
                      slug: slugify(name),
                      ...(!form.shortName || form.shortName === form.name
                        ? { shortName: name }
                        : {}),
                    });
                  }}
                />
                <Field
                  label="Short name"
                  required
                  value={form.shortName}
                  onChange={(e) => change({ shortName: e.target.value })}
                />
                <div className="sm:col-span-2">
                  <Field
                    label="Slug"
                    required
                    hint="Used in the product URL. Keep it short and clear."
                    value={form.slug}
                    readOnly
                  />
                </div>
                <Field
                  label="SKU"
                  required
                  value={form.sku}
                  onChange={(e) => change({ sku: e.target.value })}
                />
                <Select
                  label="Category"
                  value={form.category}
                  onChange={(e) =>
                    change({
                      category: e.target.value as AdminProduct['category'],
                    })
                  }
                >
                  <option value="">Select a category</option>
                  {state.categories
                    .map((item) => item.name)
                    .map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                </Select>
                <Select
                  label="Brand"
                  value={form.brand}
                  onChange={(e) => change({ brand: e.target.value })}
                >
                  <option value="">Select a brand</option>
                  {state.brands
                    .filter((item) => item.active || item.name === form.brand)
                    .map((item) => (
                      <option key={item.id}>{item.name}</option>
                    ))}
                </Select>
                <Select
                  label="Visibility"
                  value={form.publication}
                  onChange={(e) =>
                    change({
                      publication: e.target.value as AdminProduct['publication'],
                    })
                  }
                >
                  <option>Draft</option>
                  <option>Published</option>
                  <option>Archived</option>
                </Select>
                <div className="sm:col-span-2">
                  <Textarea
                    label="Description"
                    value={form.description}
                    rows={4}
                    onChange={(e) => change({ description: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-[12px]">Tags</label>
                  <div className="mb-3 flex flex-wrap gap-2">
                    {form.tags.map((t) => (
                      <Badge key={t}>
                        {t}
                        <button
                          type="button"
                          aria-label={`Remove tag ${t}`}
                          onClick={() =>
                            change({
                              tags: form.tags.filter((tag) => tag !== t),
                            })
                          }
                        >
                          <LuX size={11} />
                        </button>
                      </Badge>
                    ))}
                  </div>
                  <datalist id="catalog-attributes">
                    {state.attributes
                      .filter((item) => item.active)
                      .map((item) => (
                        <option key={item.id} value={item.name} />
                      ))}
                  </datalist>
                  <div className="flex gap-2">
                    <Field
                      aria-label="New product tag"
                      list="catalog-attributes"
                      value={tag}
                      onChange={(e) => setTag(e.target.value)}
                      placeholder="USB-C, fast charging..."
                    />
                    <Button
                      onClick={() => {
                        if (tag.trim()) {
                          change({
                            tags: Array.from(new Set([...form.tags, tag.trim()])),
                          });
                          setTag('');
                        }
                      }}
                    >
                      <LuPlus size={16} />
                      Add
                    </Button>
                  </div>
                </div>
              </div>
            </Panel>
          )}
          {(tab === 'Basic information' || tab === 'Images') && (
            <ProductGalleryEditor
              onFilesSelected={handleImageFiles}
              images={form.images}
              onChange={(images) => change({ images })}
            />
          )}
          {tab === 'Pricing' && (
            <Panel>
              <h2 className={panelTitle}>Clear prices. Clear savings.</h2>
              <div className="my-5 grid gap-3 sm:grid-cols-2">
                <Field
                  label="Selling price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price || ''}
                  onChange={(e) => change({ price: Number(e.target.value) })}
                />
                <Field
                  label="Original price"
                  type="number"
                  step="0.01"
                  value={form.originalPrice ?? ''}
                  onChange={(e) =>
                    change({
                      originalPrice: e.target.value === '' ? undefined : Number(e.target.value),
                    })
                  }
                />
              </div>
              <Badge>
                {salePercent(form)
                  ? `${salePercent(form)}% product discount`
                  : 'Full-price product'}
              </Badge>
              <p className="text-[12px] leading-6 text-[#8d8374]">
                Coupons apply only to full-price individual products. Bundle purchases use their own
                savings tiers.
              </p>
            </Panel>
          )}
          {tab === 'Specifications' && (
            <Panel>
              <h2 className={panelTitle}>Specifications</h2>
              <p className="text-[11px] text-[#908576]">
                Use consistent attributes so customers can compare products.
              </p>
              <div className="space-y-3">
                {Object.entries(form.specs).map(([key, value]) => (
                  <div key={key} className="flex items-end gap-2">
                    <div className="min-w-0 flex-1">
                      <Field
                        label={key}
                        value={value}
                        onChange={(e) =>
                          change({
                            specs: { ...form.specs, [key]: e.target.value },
                          })
                        }
                      />
                    </div>
                    <Button
                      aria-label={`Remove ${key}`}
                      onClick={() => {
                        const next = { ...form.specs };
                        delete next[key];
                        change({ specs: next });
                      }}
                    >
                      <LuX size={14} />
                    </Button>
                  </div>
                ))}
              </div>
              <div className="mt-5 grid gap-3 border-t border-[#eee5d7] pt-4 sm:grid-cols-2">
                <Field
                  label="New attribute"
                  value={spec}
                  onChange={(e) => setSpec(e.target.value)}
                  placeholder="Wattage, connector, compatibility"
                />
                <Field
                  label="Value"
                  value={specValue}
                  onChange={(e) => setSpecValue(e.target.value)}
                />
              </div>
              <Button
                className="mt-3"
                onClick={() => {
                  if (!spec.trim() || !specValue.trim())
                    return toast.error('Enter an attribute and value.');
                  if (form.specs[spec.trim()] != null)
                    return toast.error('This attribute already exists.');
                  change({
                    specs: { ...form.specs, [spec.trim()]: specValue.trim() },
                  });
                  setSpec('');
                  setSpecValue('');
                }}
              >
                <LuPlus size={14} />
                Add specification
              </Button>
            </Panel>
          )}
          {tab === 'Inventory' && (
            <Panel>
              <h2 className={panelTitle}>Inventory</h2>
              <div className="my-5 grid grid-cols-2 gap-3">
                <Field
                  label="Physical stock"
                  type="number"
                  step="1"
                  min="0"
                  value={form.stock}
                  onChange={(e) => change({ stock: Number(e.target.value) })}
                />
                <Field
                  label="Low-stock threshold"
                  type="number"
                  min="0"
                  step="1"
                  value={form.lowStock}
                  onChange={(e) => change({ lowStock: Number(e.target.value) })}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge>Reserved {reservedStock(state.orders, form.id)}</Badge>
                <Badge tone="green">Available {availableStock(state, form)}</Badge>
              </div>
              <Button href="/admin/inventory" variant="quiet" className="mt-4">
                <LuPackage size={15} />
                Stock adjustment history
              </Button>
            </Panel>
          )}
          {tab === 'Recommendations' && (
            <Panel>
              <h2 className={panelTitle}>Complete the setup</h2>
              {!id ? (
                <p className="text-[12px] text-[#8f8371]">
                  Save this product first to configure its partner.
                </p>
              ) : (
                <>
                  <div className="mt-4 flex items-center gap-3">
                    <ProductThumb src={partner?.images[0]} name={partner?.name} />
                    <span className="flex-1 text-[12px]">
                      {partner?.name ?? 'No partner selected'}
                    </span>
                    <Button href={`/admin/partners?product=${id}`} small>
                      Choose partner <LuArrowRight size={13} />
                    </Button>
                  </div>
                </>
              )}
            </Panel>
          )}
        </div>
        <ProductPreview product={form} onChange={change} />
      </div>
    </>
  );
}
