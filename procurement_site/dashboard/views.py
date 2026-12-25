from django.shortcuts import render


def home(request):
    return render(request, "dashboard/index.html")


def equipment(request):
    return render(request, "dashboard/equipment.html")


def purchase_orders(request):
    return render(request, "dashboard/purchase_orders.html")


def tokens(request):
    return render(request, "dashboard/tokens.html")
