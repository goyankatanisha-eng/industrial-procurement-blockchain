'use strict';

const { Contract } = require('fabric-contract-api');

class ProcurementContract extends Contract {

    // Register new equipment - Supplier (Org1) only
    async RegisterEquipment(ctx, equipmentId, name, manufacturer, serialNumber, year) {

        if (ctx.clientIdentity.getMSPID() !== 'Org1MSP') {
            throw new Error('Only Supplier (Org1) can register equipment');
        }

        const existing = await ctx.stub.getState(equipmentId);

        if (existing && existing.length > 0) {
            throw new Error(`Equipment ${equipmentId} already exists`);
        }

        const equipment = {
            equipmentId,
            name,
            manufacturer,
            serialNumber,
            year,
            owner: 'Org1MSP',
            status: 'REGISTERED',
            inspectionStatus: 'PENDING',
            paymentStatus: 'UNPAID'
        };

        await ctx.stub.putState(equipmentId, Buffer.from(JSON.stringify(equipment)));

        return JSON.stringify(equipment);
    }

    // Create purchase order - Manufacturer (Org2) only
    async CreatePurchaseOrder(ctx, poId, equipmentId) {

        if (ctx.clientIdentity.getMSPID() !== 'Org2MSP') {
            throw new Error('Only Manufacturer (Org2) can create purchase orders');
        }

        const equipmentData = await ctx.stub.getState(equipmentId);

        if (!equipmentData || equipmentData.length === 0) {
            throw new Error('Equipment does not exist');
        }

        const po = {
            poId,
            equipmentId,
            buyer: 'Org2MSP',
            seller: 'Org1MSP',
            status: 'CREATED',
            paymentStatus: 'UNPAID'
        };

        const existing = await ctx.stub.getState(poId);
        if (existing && existing.length > 0) {
            throw new Error('Purchase order already exists');
        }

        await ctx.stub.putState(poId, Buffer.from(JSON.stringify(po)));

        return JSON.stringify(po);
    }

    // Dispatch equipment - Supplier (Org1) only
    async DispatchEquipment(ctx, equipmentId) {

        if (ctx.clientIdentity.getMSPID() !== 'Org1MSP') {
            throw new Error('Only Supplier (Org1) can dispatch equipment');
        }

        const data = await ctx.stub.getState(equipmentId);

        if (!data || data.length === 0) {
            throw new Error('Equipment does not exist');
        }

        const equipment = JSON.parse(data.toString());

        if (equipment.status !== 'REGISTERED') {
            throw new Error('Equipment cannot be dispatched in its current status');
        }

        equipment.status = 'DISPATCHED';

        await ctx.stub.putState(equipmentId, Buffer.from(JSON.stringify(equipment)));

        return JSON.stringify(equipment);
    }

    // Record inspection - Inspection Agency (Org3) only
    async RecordInspection(ctx, equipmentId, result, remarks) {

        if (ctx.clientIdentity.getMSPID() !== 'Org3MSP') {
            throw new Error('Only Inspection Agency (Org3) can inspect equipment');
        }

        const data = await ctx.stub.getState(equipmentId);

        if (!data || data.length === 0) {
            throw new Error('Equipment does not exist');
        }

        const equipment = JSON.parse(data.toString());

        if (equipment.status !== 'DISPATCHED') {
            throw new Error('Equipment must be dispatched before inspection');
        }

        if (!['APPROVED', 'REJECTED'].includes(result)) {
            throw new Error('Inspection result must be APPROVED or REJECTED');
        }

        equipment.inspectionStatus = result;
        equipment.inspectionRemarks = remarks;

        await ctx.stub.putState(equipmentId, Buffer.from(JSON.stringify(equipment)));

        return JSON.stringify(equipment);
    }

    // Complete payment - Manufacturer (Org2) only
    async MarkPaymentCompleted(ctx, equipmentId) {

        if (ctx.clientIdentity.getMSPID() !== 'Org2MSP') {
            throw new Error('Only Manufacturer (Org2) can complete payment');
        }

        const data = await ctx.stub.getState(equipmentId);

        if (!data || data.length === 0) {
            throw new Error('Equipment does not exist');
        }

        const equipment = JSON.parse(data.toString());

        if (equipment.inspectionStatus !== 'APPROVED') {
            throw new Error('Payment allowed only after inspection approval');
        }

        if (equipment.paymentStatus === 'PAID') {
            throw new Error('Payment has already been completed');
        }

        equipment.paymentStatus = 'PAID';

        await ctx.stub.putState(equipmentId, Buffer.from(JSON.stringify(equipment)));

        return JSON.stringify(equipment);
    }

    // Transfer ownership - Supplier (Org1) only
    async TransferOwnership(ctx, equipmentId) {

        if (ctx.clientIdentity.getMSPID() !== 'Org1MSP') {
            throw new Error('Only Supplier (Org1) can transfer ownership');
        }

        const data = await ctx.stub.getState(equipmentId);

        if (!data || data.length === 0) {
            throw new Error('Equipment does not exist');
        }

        const equipment = JSON.parse(data.toString());

        if (equipment.paymentStatus !== 'PAID') {
            throw new Error('Ownership can transfer only after payment');
        }

        equipment.owner = 'Org2MSP';
        equipment.status = 'TRANSFERRED';

        await ctx.stub.putState(equipmentId, Buffer.from(JSON.stringify(equipment)));

        return JSON.stringify(equipment);
    }

    // Query equipment
    async GetEquipment(ctx, equipmentId) {

        const data = await ctx.stub.getState(equipmentId);

        if (!data || data.length === 0) {
            throw new Error('Equipment does not exist');
        }

        return data.toString();
    }
    // Store confidential supplier details

async StorePrivateDetails(ctx, poId) {

    const mspId = ctx.clientIdentity.getMSPID();

    if (!['Org1MSP', 'Org2MSP'].includes(mspId)) {
        throw new Error('Only Org1 and Org2 can store private details');
    }

    const poData = await ctx.stub.getState(poId);

    if (!poData || poData.length === 0) {
        throw new Error('Purchase order does not exist');
    }

    const transientData = ctx.stub.getTransient();
    const privateData = transientData.get('privateDetails');

    if (!privateData || privateData.length === 0) {
        throw new Error('Private details must be provided as transient data');
    }

    let details;

    try {
        details = JSON.parse(privateData.toString());
    } catch (error) {
        throw new Error('Invalid private details JSON');
    }

    await ctx.stub.putPrivateData(
        'collectionSupplierPrivateDetails',
        poId,
        Buffer.from(JSON.stringify(details))
    );

    return 'Private details stored successfully';
}


    // Read confidential supplier details
    async GetPrivateDetails(ctx, poId) {

        const mspId = ctx.clientIdentity.getMSPID();

        if (!['Org1MSP', 'Org2MSP'].includes(mspId)) {
            throw new Error('Only Org1 and Org2 can read private details');
        }

        const data = await ctx.stub.getPrivateData(
            'collectionSupplierPrivateDetails',
            poId
        );

        if (!data || data.length === 0) {
            throw new Error('Private details not found');
        }

        return data.toString();
    }
    // Retrieve public equipment transaction history
    async GetEquipmentHistory(ctx, equipmentId) {

        const equipmentData = await ctx.stub.getState(equipmentId);

        if (!equipmentData || equipmentData.length === 0) {
            throw new Error('Equipment does not exist');
        }

        const iterator = await ctx.stub.getHistoryForKey(equipmentId);
        const history = [];

        try {
            while (true) {
                const result = await iterator.next();

                if (result.value) {
                    const record = result.value;

                    history.push({
                        txId: record.tx_id,
                        timestamp: record.timestamp,
                        isDelete: record.is_delete,
                        value: record.value && record.value.length > 0
                            ? JSON.parse(record.value.toString('utf8'))
                            : null
                    });
                }

                if (result.done) {
                    await iterator.close();
                    break;
                }
            }
        } catch (error) {
            await iterator.close();
            throw error;
        }

        return JSON.stringify(history);
    }
}

module.exports = ProcurementContract;
