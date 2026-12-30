# Box Manufacturing ERP

The domain language of the desktop ERP used by a corrugated box manufacturer: customer companies, their box models, and the documents that record orders, deliveries and payments.

## Language

**Company**:
A customer organization that buys manufactured boxes and owns its box models, purchase orders, challans and credits.
_Avoid_: Customer, client, party, account

**Box Model**:
A box specification owned by a **Company**: its size, paper and ply, flute type, rates and calculation mode, reused whenever that company orders the same box.
_Avoid_: Model, product, item

**Purchase Order**:
A **Company**'s order for a quantity of a **Box Model**, recorded with its number and date.
_Avoid_: PO, order

**Challan**:
A delivery document recording boxes dispatched to a **Company**.
_Avoid_: Delivery note, dispatch note

**Credit**:
A payment received from a **Company**, by bank or in cash.
_Avoid_: Payment, receipt
