from django.urls import path
from . import views

urlpatterns = [
    path("", views.home, name="home"),
    path("equipment/", views.equipment, name="equipment"),
    path("purchase-orders/", views.purchase_orders, name="purchase_orders"),
    path("tokens/", views.tokens, name="tokens"),
]
