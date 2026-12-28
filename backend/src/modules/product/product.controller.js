import { addProductService, deleteProductService, getProductsService, getProductByIdService, refreshProductPriceService, toggleFavoriteService, setTargetPriceService, toggleStockAlertService, searchProductsService } from "./product.service.js";
import { searchProduct, searchAllSites } from "../../services/scrapers/index.js";
import { productSchemaValidation } from "./product.validation.js";
import { sendErrorResponse } from "../../utils/errorHandler.js";

// export const addProduct = async(req,res)=>{
//     try {
//         const parsed = productSchemaValidation.parse(req.body);

//         const product = await addProductService(
//             req.user._id,
//             parsed
//         );

//         res.status(201).json(product);
//     } catch (error) {
//          res.status(400).json({
//            error: error.message,
//          });
//     };
// };

export const addProduct = async (req, res) => {
  try {
    // Validate body
    const parsed = productSchemaValidation.parse(req.body);

    // Add product (accepts optional client-extracted fields from extension)
    const product = await addProductService(req.user._id, parsed);

    res.status(201).json(product);
  } catch (error) {
    sendErrorResponse(res, error, 400);
  }
};
export const getProducts = async(req,res)=>{
    try {
        const products = await getProductsService(req.user._id);

        res.status(200).json(products);
    } catch (error) {
        sendErrorResponse(res, error, 400);
    }
};

export const deleteProduct = async(req,res)=>{
    try {
        const product = await deleteProductService(
            req.params.id,
            req.user._id
        );

       res.status(200).json({
         message: "Product deleted",
         product,
       });
  
    } catch (error) {
         sendErrorResponse(res, error, 400);
    }
}

export const getProductById = async (req, res) => {
  try {
    const product = await getProductByIdService(req.params.id, req.user._id);
    res.status(200).json(product);
  } catch (error) {
    sendErrorResponse(res, error, 404);
  }
};

export const refreshProductPrice = async (req, res) => {
  try {
    const product = await refreshProductPriceService(req.params.id, req.user._id);
    res.status(200).json(product);
  } catch (error) {
    sendErrorResponse(res, error, 400);
  }
};

export const toggleFavorite = async (req, res) => {
  try {
    const product = await toggleFavoriteService(req.params.id, req.user._id);
    res.status(200).json({
      message: "Favorite status updated",
      product
    });
  } catch (error) {
    sendErrorResponse(res, error, 400);
  }
};

export const setTargetPrice = async (req, res) => {
  try {
    const product = await setTargetPriceService(req.params.id, req.user._id, req.body.targetPrice);
    res.status(200).json({
      message: "Price alert updated",
      product,
    });
  } catch (error) {
    sendErrorResponse(res, error, 400);
  }
};

export const toggleStockAlert = async (req, res) => {
  try {
    const product = await toggleStockAlertService(req.params.id, req.user._id);
    res.status(200).json({
      message: "Stock alert status updated",
      product,
    });
  } catch (error) {
    sendErrorResponse(res, error, 400);
  }
};


export const compareProduct = async (req, res) => {
  try {
    const { query, targetSite } = req.body;
    if (!query || !targetSite) {
      return res.status(400).json({ error: "Missing query or targetSite" });
    }

    // "all" — used by Myntra and any product wanting cross-site comparison
    if (targetSite === "all") {
      const results = await searchAllSites(query);
      if (!results.length) {
        return res.status(404).json({ error: "Could not find product on any platform" });
      }
      return res.status(200).json(results);
    }

    const competitorProduct = await searchProduct(query, targetSite);
    if (!competitorProduct) {
      return res.status(404).json({ error: `Could not find product on ${targetSite}` });
    }

    res.status(200).json(competitorProduct);
  } catch (error) {
    sendErrorResponse(res, error, 400);
  }
};

export const searchProducts = async (req, res) => {
  try {
    const { search, site, sortBy, page = 1, limit = 9 } = req.query;
    
    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 9));
    
    const result = await searchProductsService(
      req.user._id,
      search,
      site,
      sortBy,
      parsedPage,
      parsedLimit
    );
    
    res.status(200).json(result);
  } catch (error) {
    sendErrorResponse(res, error, 400);
  }
};
