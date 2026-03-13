import { Router, type IRouter } from "express";
import healthRouter from "./health";
import inventoryRouter from "./inventory";
import categoriesRouter from "./categories";

const router: IRouter = Router();

router.use(healthRouter);
router.use(inventoryRouter);
router.use(categoriesRouter);

export default router;
