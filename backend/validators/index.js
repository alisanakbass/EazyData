import { body, param, query, validationResult } from 'express-validator';

/**
 * Validation hatalarını kontrol eden middleware
 * Hata varsa 400 Bad Request döner
 */
export const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        console.error('❌ Validation Errors:', JSON.stringify(errors.array(), null, 2));
        return res.status(400).json({
            error: 'Validation Error',
            message: 'Gönderilen veri geçersiz',
            details: errors.array().map(err => ({
                field: err.path,
                message: err.msg,
                value: err.value
            }))
        });
    }

    next();
};

/**
 * Login Validation
 */
export const validateLogin = [
    body('username')
        .trim()
        .notEmpty().withMessage('Kullanıcı adı gereklidir')
        .isLength({ min: 3, max: 50 }).withMessage('Kullanıcı adı 3-50 karakter arası olmalıdır')
        .matches(/^[a-zA-Z0-9_]+$/).withMessage('Kullanıcı adı sadece harf, rakam ve alt çizgi içerebilir'),

    body('password')
        .notEmpty().withMessage('Şifre gereklidir')
        .isLength({ min: 6 }).withMessage('Şifre en az 6 karakter olmalıdır'),

    handleValidationErrors
];

/**
 * User Creation Validation
 */
export const validateUserCreation = [
    body('username')
        .trim()
        .notEmpty().withMessage('Kullanıcı adı gereklidir')
        .isLength({ min: 3, max: 50 }).withMessage('Kullanıcı adı 3-50 karakter arası olmalıdır')
        .matches(/^[a-zA-Z0-9_]+$/).withMessage('Kullanıcı adı sadece harf, rakam ve alt çizgi içerebilir')
        .customSanitizer(value => value.toLowerCase()), // Küçük harfe çevir

    body('password')
        .notEmpty().withMessage('Şifre gereklidir')
        .isLength({ min: 6, max: 100 }).withMessage('Şifre 6-100 karakter arası olmalıdır')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])|(?=.*\d)/).withMessage('Şifre en az bir büyük harf veya rakam içermelidir'),

    body('fullName')
        .trim()
        .notEmpty().withMessage('Ad soyad gereklidir')
        .isLength({ min: 2, max: 100 }).withMessage('Ad soyad 2-100 karakter arası olmalıdır')
        .escape(), // XSS koruması

    body('role')
        .optional()
        .isIn(['ADMIN', 'PERSONEL']).withMessage('Geçersiz rol'),

    handleValidationErrors
];

/**
 * Product Creation Validation
 */
export const validateProductCreation = [
    body('name')
        .trim()
        .notEmpty().withMessage('Ürün adı gereklidir')
        .isLength({ min: 1, max: 200 }).withMessage('Ürün adı 1-200 karakter arası olmalıdır')
        .escape(),

    body('brand')
        .optional({ checkFalsy: true })
        .trim()
        .isLength({ max: 100 }).withMessage('Marka adı en fazla 100 karakter olabilir')
        .escape(),

    body('barcode')
        .optional({ checkFalsy: true })
        .trim()
        .isLength({ min: 3, max: 100 }).withMessage('Barkod 3-100 karakter arası olmalıdır'),

    body('quantity')
        .notEmpty().withMessage('Miktar gereklidir')
        .isNumeric().withMessage('Miktar sayısal olmalıdır')
        .isFloat({ min: 0 }).withMessage('Miktar 0 veya daha büyük olmalıdır'),

    body('unit')
        .trim()
        .notEmpty().withMessage('Birim gereklidir')
        .isLength({ max: 50 }).withMessage('Birim en fazla 50 karakter olabilir')
        .escape(),

    body('category')
        .optional()
        .trim()
        .isLength({ max: 100 }).withMessage('Kategori en fazla 100 karakter olabilir')
        .escape(),

    body('subCategory')
        .optional()
        .trim()
        .isLength({ max: 100 }).withMessage('Alt kategori en fazla 100 karakter olabilir')
        .escape(),

    body('productType')
        .optional()
        .trim()
        .isLength({ max: 100 }).withMessage('Ürün tipi en fazla 100 karakter olabilir')
        .escape(),

    body('purchasePrice')
        .optional({ checkFalsy: true })
        .isNumeric().withMessage('Alış fiyatı sayısal olmalıdır'),

    body('salePrice')
        .optional({ checkFalsy: true })
        .isNumeric().withMessage('Satış fiyatı sayısal olmalıdır'),

    body('minStock')
        .optional({ checkFalsy: true })
        .isNumeric().withMessage('Minimum stok sayısal olmalıdır'),

    body('location')
        .optional({ checkFalsy: true })
        .trim()
        .isLength({ max: 200 }).withMessage('Konum en fazla 200 karakter olabilir')
        .escape(),

    body('createdBy')
        .optional()
        .trim()
        .isLength({ max: 50 }).withMessage('CreatedBy en fazla 50 karakter olabilir')
        .escape(),

    body('createdByName')
        .optional()
        .trim()
        .isLength({ max: 100 }).withMessage('CreatedByName en fazla 100 karakter olabilir')
        .escape(),

    handleValidationErrors
];

/**
 * Product Update Validation
 */
export const validateProductUpdate = [
    param('id')
        .isInt({ min: 1 }).withMessage('Geçersiz ürün ID'),

    ...validateProductCreation.slice(0, -1), // Ürün oluşturma validasyonlarını kullan (son handleValidationErrors hariç)

    handleValidationErrors
];

/**
 * ID Parameter Validation
 */
export const validateIdParam = [
    param('id')
        .isInt({ min: 1 }).withMessage('Geçersiz ID parametresi'),

    handleValidationErrors
];

/**
 * Brand/Category/Unit Creation Validation
 */
export const validateCatalogCreation = [
    body('name')
        .trim()
        .notEmpty().withMessage('İsim gereklidir')
        .isLength({ min: 2, max: 100 }).withMessage('İsim 2-100 karakter arası olmalıdır')
        .escape(),

    body('createdBy')
        .optional()
        .trim()
        .isLength({ max: 50 }).withMessage('CreatedBy en fazla 50 karakter olabilir')
        .escape(),

    handleValidationErrors
];

/**
 * Supplier Creation Validation
 */
export const validateSupplierCreation = [
    body('name')
        .trim()
        .notEmpty().withMessage('Tedarikçi adı gereklidir')
        .isLength({ min: 2, max: 200 }).withMessage('Tedarikçi adı 2-200 karakter arası olmalıdır')
        .escape(),

    body('contact')
        .optional()
        .trim()
        .isLength({ max: 200 }).withMessage('İletişim bilgisi en fazla 200 karakter olabilir')
        .escape(),

    body('address')
        .optional()
        .trim()
        .isLength({ max: 500 }).withMessage('Adres en fazla 500 karakter olabilir')
        .escape(),

    body('createdBy')
        .optional()
        .trim()
        .isLength({ max: 50 }).withMessage('CreatedBy en fazla 50 karakter olabilir')
        .escape(),

    handleValidationErrors
];

/**
 * Bulk Delete Validation
 */
export const validateBulkDelete = [
    body('ids')
        .isArray({ min: 1 }).withMessage('En az bir ID gereklidir')
        .custom((ids) => {
            if (!ids.every(id => Number.isInteger(id) && id > 0)) {
                throw new Error('Tüm ID\'ler pozitif tam sayı olmalıdır');
            }
            return true;
        }),

    handleValidationErrors
];

/**
 * Refresh Token Validation
 */
export const validateRefreshToken = [
    body('refreshToken')
        .notEmpty().withMessage('Refresh token gereklidir')
        .isJWT().withMessage('Geçersiz token formatı'),

    handleValidationErrors
];

/**
 * Search Query Validation
 */
export const validateSearchQuery = [
    query('q')
        .optional()
        .trim()
        .isLength({ max: 200 }).withMessage('Arama terimi en fazla 200 karakter olabilir')
        .escape(),

    query('category')
        .optional()
        .trim()
        .isLength({ max: 100 }).withMessage('Kategori en fazla 100 karakter olabilir')
        .escape(),

    query('brand')
        .optional()
        .trim()
        .isLength({ max: 100 }).withMessage('Marka en fazla 100 karakter olabilir')
        .escape(),

    query('page')
        .optional()
        .isInt({ min: 1 }).withMessage('Sayfa numarası 1 veya daha büyük olmalıdır'),

    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 }).withMessage('Limit 1-100 arası olmalıdır'),

    handleValidationErrors
];

export default {
    handleValidationErrors,
    validateLogin,
    validateUserCreation,
    validateProductCreation,
    validateProductUpdate,
    validateIdParam,
    validateCatalogCreation,
    validateSupplierCreation,
    validateBulkDelete,
    validateRefreshToken,
    validateSearchQuery
};
