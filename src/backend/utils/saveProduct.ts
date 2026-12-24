import { lockCategoryWrite, unlockCategoryWrite } from './categoryLock';
import Category from '../models/Category';
import { beginProductWrite, finishProductWrite } from './productCache';
import Product from '../models/Product';
import { productSchema } from '../validation/product';
import { adminProduct } from '../products';
import { readProductForm, productFailure } from './productRequest';
import { uploadProductImage, deleteProductImages } from './productImages';
import { sendError } from './response';
import { NextResponse } from 'next/server';

export async function saveProduct(request: Request, id?: string) {
  let committed = false;
  let categoryLock: string | null = null;
  let writeToken: string | null = null;
  const uploaded: { url: string; publicId: string }[] = [];
  try {
    const body = await readProductForm(request);

    if (body.response) return body.response;
    const parsed = productSchema.safeParse(body.data);

    if (!parsed.success)
      return sendError(400, parsed.error.issues[0]?.message || 'Invalid product.');
    const data = parsed.data;
    const product = id ? await Product.findById(id) : new Product();

    if (!product) return sendError(404, 'Product not found.');

    if (id && (data.version == null || data.version !== product.__v))
      return sendError(409, 'Product changed. Reload before editing again.');
    const previousBrand = product.brand;
    const previous = product.images.map((image) => ({ url: image.url, publicId: image.publicId }));
    const images: { url: string; publicId: string }[] = [];

    for (let i = 0; i < 5; i++) {
      const file = body.form!.get(`image${i}`);
      const url = data.images[i] || '';
      if (file instanceof File) {
        if (i >= data.images.length) {
          await deleteProductImages(uploaded);
          return sendError(400, 'Unexpected image slot.');
        }
        let image;
        try {
          image = await uploadProductImage(file);
        } catch (error) {
          await deleteProductImages(uploaded);
          console.error('Product image upload failed', {
            type: error instanceof Error ? error.name : 'UnknownError',
          });
          return sendError(
            400,
            'Image upload failed. Use JPG, PNG or WebP up to 5 MB, then try again.',
          );
        }
        uploaded.push(image);
        images.push(image);
      } else if (url) {
        const existing = previous.find((image) => image.url === url);
        if (!existing) {
          await deleteProductImages(uploaded);
          return sendError(400, 'Upload new images using the image picker.');
        }
        images.push(existing);
      }
    }

    product.set({
      name: data.name,
      shortName: data.shortName,
      sku: data.sku,
      brand: data.brand,
      category: data.category,
      description: data.description,
      price: data.price,
      originalPrice: data.originalPrice,
      stock: data.stock,
      lowStock: data.lowStock,
      condition: data.condition,
      publication: data.publication,
      tags: data.tags,
      specs: data.specs,
      bundleEligible: data.bundleEligible,
      newArrival: data.newArrival,
      bestSeller: data.bestSeller,
      premium: data.premium,
      images,
    });

    writeToken = await beginProductWrite();
    categoryLock = await lockCategoryWrite();
    if (!categoryLock) {
      await deleteProductImages(uploaded);
      return sendError(409, 'Catalog is being updated. Please try again.');
    }
    if (!(await Category.exists({ type: 'category', name: data.category }).maxTimeMS(5000))) {
      await deleteProductImages(uploaded);
      return sendError(400, 'Select an existing category from the catalog.');
    }
    if (
      !(await Category.exists({
        type: 'brand',
        name: data.brand,
        ...(id && previousBrand === data.brand ? {} : { active: true }),
      }).maxTimeMS(5000))
    ) {
      await deleteProductImages(uploaded);
      return sendError(400, 'Select an existing brand from the catalog.');
    }
    await product.save();
    committed = true;
    await deleteProductImages(
      previous.filter((image) => !images.some((kept) => kept.url === image.url)),
    );
    return NextResponse.json(
      {
        success: true,
        message: id ? 'Product updated.' : 'Product created.',
        product: adminProduct(product.toObject()),
      },
      { status: id ? 200 : 201, headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (error) {
    if (!committed) await deleteProductImages(uploaded);
    return productFailure(error);
  } finally {
    if (categoryLock) await unlockCategoryWrite(categoryLock);
    if (writeToken) await finishProductWrite(writeToken);
  }
}
