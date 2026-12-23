'use strict';

const { Contract } = require('fabric-contract-api');

class IndustrialCoin extends Contract {

    // Initialize token supply - Org1 only, once
    async InitLedger(ctx) {
        const existing = await ctx.stub.getState('IDC_TOKEN');

        if (existing && existing.length > 0) {
            throw new Error('IndustrialCoin is already initialized');
        }

        if (ctx.clientIdentity.getMSPID() !== 'Org1MSP') {
            throw new Error('Only Org1 can initialize IndustrialCoin');
        }

        const totalSupply = 1000000;
        const clientId = ctx.clientIdentity.getID();
        const balanceKey = ctx.stub.createCompositeKey('balance', [clientId]);

        const token = {
            name: 'IndustrialCoin',
            symbol: 'IDC',
            totalSupply
        };

        await ctx.stub.putState('IDC_TOKEN', Buffer.from(JSON.stringify(token)));
        await ctx.stub.putState(balanceKey, Buffer.from(String(totalSupply)));

        return JSON.stringify(token);
    }

    // Get token information
    async GetTokenDetails(ctx) {
        const data = await ctx.stub.getState('IDC_TOKEN');

        if (!data || data.length === 0) {
            throw new Error('IndustrialCoin has not been initialized');
        }

        return data.toString();
    }

    // Get caller balance
    async GetMyBalance(ctx) {
        const clientId = ctx.clientIdentity.getID();
        const balanceKey = ctx.stub.createCompositeKey('balance', [clientId]);
        const data = await ctx.stub.getState(balanceKey);

        return data.length === 0 ? '0' : data.toString();
    }

    // Get caller identity
    async GetMyIdentity(ctx) {
        return ctx.clientIdentity.getID();
    }

    // Transfer tokens
    async Transfer(ctx, recipientId, amount) {
        const value = Number(amount);

        if (!Number.isSafeInteger(value) || value <= 0) {
            throw new Error('Amount must be a positive whole number');
        }

        const senderId = ctx.clientIdentity.getID();

        if (!recipientId || recipientId === senderId) {
            throw new Error('Invalid recipient');
        }

        const senderKey = ctx.stub.createCompositeKey('balance', [senderId]);
        const recipientKey = ctx.stub.createCompositeKey('balance', [recipientId]);

        const senderData = await ctx.stub.getState(senderKey);
        const senderBalance = senderData.length === 0 ? 0 : Number(senderData.toString());

        if (senderBalance < value) {
            throw new Error('Insufficient IndustrialCoin balance');
        }

        const recipientData = await ctx.stub.getState(recipientKey);
        const recipientBalance = recipientData.length === 0 ? 0 : Number(recipientData.toString());

        await ctx.stub.putState(senderKey, Buffer.from(String(senderBalance - value)));
        await ctx.stub.putState(recipientKey, Buffer.from(String(recipientBalance + value)));

        return 'Transfer successful';
    }

    // Mint tokens - Org1 only
    async Mint(ctx, amount) {
        if (ctx.clientIdentity.getMSPID() !== 'Org1MSP') {
            throw new Error('Only Org1 can mint IndustrialCoin');
        }

        const value = Number(amount);

        if (!Number.isSafeInteger(value) || value <= 0) {
            throw new Error('Amount must be a positive whole number');
        }

        const tokenData = await ctx.stub.getState('IDC_TOKEN');

        if (!tokenData || tokenData.length === 0) {
            throw new Error('IndustrialCoin has not been initialized');
        }

        const token = JSON.parse(tokenData.toString());
        const clientId = ctx.clientIdentity.getID();
        const balanceKey = ctx.stub.createCompositeKey('balance', [clientId]);

        const balanceData = await ctx.stub.getState(balanceKey);
        const balance = balanceData.length === 0 ? 0 : Number(balanceData.toString());

        token.totalSupply += value;

        await ctx.stub.putState('IDC_TOKEN', Buffer.from(JSON.stringify(token)));
        await ctx.stub.putState(balanceKey, Buffer.from(String(balance + value)));

        return JSON.stringify(token);
            }
                // Approve another identity to spend tokens
    async Approve(ctx, spenderId, amount) {
        const ownerId = ctx.clientIdentity.getID();
        const value = Number(amount);

        if (!spenderId || !Number.isSafeInteger(value) || value <= 0) {
            throw new Error('Invalid spender or amount');
        }

        const ownerBalance = await ctx.stub.getState(ctx.stub.createCompositeKey('balance', [ownerId]));
        if (!ownerBalance || Number(ownerBalance.toString()) < value) {
            throw new Error('Insufficient balance for approval');
        }

        const allowanceKey = ctx.stub.createCompositeKey(
            'allowance',
            [ownerId, spenderId]
        );

        await ctx.stub.putState(allowanceKey, Buffer.from(String(value)));
        return JSON.stringify({ ownerId, spenderId, allowance: value });
    }

    // Check approved spending amount
    async GetAllowance(ctx, ownerId, spenderId) {
        const allowanceKey = ctx.stub.createCompositeKey(
            'allowance',
            [ownerId, spenderId]
        );

        const allowance = await ctx.stub.getState(allowanceKey);
        return allowance && allowance.length > 0
            ? allowance.toString()
            : '0';
    }

    // Spend tokens using an approved allowance
    async TransferFrom(ctx, ownerId, recipientId, amount) {
        const spenderId = ctx.clientIdentity.getID();
        const value = Number(amount);

        if (!ownerId || !recipientId ||
            !Number.isSafeInteger(value) || value <= 0) {
            throw new Error('Invalid transfer details');
        }

        if (ownerId === recipientId) {
            throw new Error('Cannot transfer to the same identity');
        }

        const allowanceKey = ctx.stub.createCompositeKey(
            'allowance',
            [ownerId, spenderId]
        );

        const allowanceBytes = await ctx.stub.getState(allowanceKey);
        const allowance = Number(allowanceBytes.toString());

        if (!allowanceBytes || allowance < value) {
            throw new Error('Insufficient allowance');
        }

        const ownerKey = ctx.stub.createCompositeKey('balance', [ownerId]);
        const recipientKey = ctx.stub.createCompositeKey('balance', [recipientId]);

        const ownerBytes = await ctx.stub.getState(ownerKey);
        const recipientBytes = await ctx.stub.getState(recipientKey);

        const ownerBalance = Number(ownerBytes.toString());
        const recipientBalance = Number(recipientBytes.toString());

        if (!ownerBytes || ownerBalance < value) {
            throw new Error('Insufficient owner balance');
        }

        if (!Number.isSafeInteger(ownerBalance - value) ||
            !Number.isSafeInteger(recipientBalance + value)) {
            throw new Error('Invalid balance calculation');
        }

        await ctx.stub.putState(ownerKey, Buffer.from(String(ownerBalance - value)));
        await ctx.stub.putState(recipientKey, Buffer.from(String(recipientBalance + value)));
        await ctx.stub.putState(allowanceKey, Buffer.from(String(allowance - value)));

        return JSON.stringify({ ownerId, recipientId, amount: value });
    }

    // Permanently remove tokens from circulation
    async Burn(ctx, amount) {
        const ownerId = ctx.clientIdentity.getID();
        const value = Number(amount);

        if (!Number.isSafeInteger(value) || value <= 0) {
            throw new Error('Invalid burn amount');
        }

        const balanceKey = ctx.stub.createCompositeKey('balance', [ownerId]);
        const balanceBytes = await ctx.stub.getState(balanceKey);
        const balance = Number(balanceBytes.toString());

        if (!balanceBytes || balance < value) {
            throw new Error('Insufficient balance to burn');
        }

        const tokenBytes = await ctx.stub.getState('IDC_TOKEN');
        const token = JSON.parse(tokenBytes.toString());

        await ctx.stub.putState(balanceKey, Buffer.from(String(balance - value)));
        token.totalSupply -= value;
        await ctx.stub.putState('IDC_TOKEN', Buffer.from(JSON.stringify(token)));

        return JSON.stringify({ burned: value, totalSupply: token.totalSupply });
    }
}

module.exports.contracts = [IndustrialCoin];
