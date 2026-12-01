import ExcelJS from "exceljs";
import { and, asc, eq, gte, ilike, lte, or } from "drizzle-orm";
import { db } from "@/db";
import { categories, transactions } from "@/db/schema";
import { jsonError, requireSessionUser } from "@/lib/api";
import { requireActiveBook, requirePermission } from "@/lib/books";
import { format } from "date-fns";

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser(request);
    const book = await requireActiveBook(request, user.id);
    requirePermission(book, "transactions");
    const { searchParams } = new URL(request.url);

    const type = searchParams.get("type") || "all";
    const categoryId = searchParams.get("categoryId");
    const search = searchParams.get("search");
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const conditions = [eq(transactions.bookId, book.id)];

    if (type !== "all") {
      conditions.push(eq(transactions.type, type as "income" | "expense"));
    }
    if (categoryId) {
      conditions.push(eq(transactions.categoryId, categoryId));
    }
    if (from) conditions.push(gte(transactions.date, new Date(from)));
    if (to) conditions.push(lte(transactions.date, new Date(to)));
    if (search) {
      conditions.push(
        or(
          ilike(transactions.title, `%${search}%`),
          ilike(transactions.description, `%${search}%`)
        )!
      );
    }

    const rows = await db
      .select({
        title: transactions.title,
        amount: transactions.amount,
        type: transactions.type,
        date: transactions.date,
        paymentMethod: transactions.paymentMethod,
        description: transactions.description,
        categoryName: categories.name,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(and(...conditions))
      .orderBy(asc(transactions.date));

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Hisab Kitab";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Transactions");
    sheet.columns = [
      { header: "Date", key: "date", width: 14 },
      { header: "Title", key: "title", width: 28 },
      { header: "Type", key: "type", width: 12 },
      { header: "Category", key: "category", width: 18 },
      { header: "Payment Method", key: "payment", width: 16 },
      { header: "Amount", key: "amount", width: 14 },
      { header: "Description", key: "description", width: 36 },
    ];

    sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF7C3AED" },
    };

    let incomeTotal = 0;
    let expenseTotal = 0;

    for (const row of rows) {
      const amount = Number(row.amount);
      if (row.type === "income") incomeTotal += amount;
      else expenseTotal += amount;

      sheet.addRow({
        date: format(row.date, "yyyy-MM-dd"),
        title: row.title,
        type: row.type,
        category: row.categoryName || "Uncategorized",
        payment: row.paymentMethod || "cash",
        amount,
        description: row.description || "",
      });
    }

    const summary = workbook.addWorksheet("Summary");
    summary.columns = [
      { header: "Metric", key: "metric", width: 24 },
      { header: "Value", key: "value", width: 18 },
    ];
    summary.getRow(1).font = { bold: true };
    summary.addRow({ metric: "Total Records", value: rows.length });
    summary.addRow({ metric: "Total Income", value: incomeTotal });
    summary.addRow({ metric: "Total Expenses", value: expenseTotal });
    summary.addRow({
      metric: "Net",
      value: incomeTotal - expenseTotal,
    });
    summary.addRow({
      metric: "Exported At",
      value: format(new Date(), "yyyy-MM-dd HH:mm"),
    });

    const incomeSheet = workbook.addWorksheet("Income");
    incomeSheet.columns = sheet.columns;
    incomeSheet.getRow(1).font = { bold: true };
    rows
      .filter((r) => r.type === "income")
      .forEach((row) => {
        incomeSheet.addRow({
          date: format(row.date, "yyyy-MM-dd"),
          title: row.title,
          type: row.type,
          category: row.categoryName || "Uncategorized",
          payment: row.paymentMethod || "cash",
          amount: Number(row.amount),
          description: row.description || "",
        });
      });

    const expenseSheet = workbook.addWorksheet("Expenses");
    expenseSheet.columns = sheet.columns;
    expenseSheet.getRow(1).font = { bold: true };
    rows
      .filter((r) => r.type === "expense")
      .forEach((row) => {
        expenseSheet.addRow({
          date: format(row.date, "yyyy-MM-dd"),
          title: row.title,
          type: row.type,
          category: row.categoryName || "Uncategorized",
          payment: row.paymentMethod || "cash",
          amount: Number(row.amount),
          description: row.description || "",
        });
      });

    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `hisab-kitab-transactions-${format(new Date(), "yyyyMMdd-HHmm")}.xlsx`;

    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("[export]", error);
    return jsonError("Failed to export transactions", 500);
  }
}
