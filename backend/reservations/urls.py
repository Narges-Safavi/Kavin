from django.urls import path, re_path
from . import panel
from . import views, teckon
from .password_reset import ResetRequestView, ResetConfirmView

urlpatterns = [
    path("panel/plans/", panel.Plans.as_view()),
    path("panel/month/", panel.Month.as_view()),
    re_path(r"^panel/(?P<scope>account|manage)/$", panel.Summary.as_view()),
    re_path(r"^panel/(?P<scope>account|manage)/history/$", panel.History.as_view()),
    re_path(r"^panel/account/(?P<action>profile|password)/$", panel.SettingsView.as_view()),
    re_path(r"^panel/manage/(?P<action>space|plan|close|open|cancel)/$", panel.Management.as_view()),
    path("teckon/availability/", teckon.Inventory.as_view()),
    path("teckon/bookings/", teckon.Reserve.as_view()),
    path("teckon/test-payment/", teckon.Payment.as_view()),
    path("auth/password-reset/", ResetRequestView.as_view(), name="password-reset"),
    path("auth/password-reset/confirm/", ResetConfirmView.as_view(), name="password-reset-confirm"),
    path("auth/register/", views.RegisterView.as_view(), name="register"),
    path("auth/login/", views.LoginView.as_view(), name="login"),
    path("auth/me/", views.MeView.as_view(), name="me"),
    path("auth/logout/", views.LogoutView.as_view(), name="logout"),
    path("spaces/", views.SpaceListView.as_view(), name="spaces"),
    path("spaces/<int:pk>/", views.SpaceDetailView.as_view(), name="space-detail"),
    path("spaces/<int:pk>/availability/", views.AvailabilityView.as_view(), name="availability"),
    path("spaces/<int:pk>/quote/", views.QuoteView.as_view(), name="quote"),
    path("bookings/", views.BookingListView.as_view(), name="bookings"),
    path("bookings/<uuid:pk>/", views.BookingDetailView.as_view(), name="booking-detail"),
    path("bookings/<uuid:pk>/cancel/", views.CancelView.as_view(), name="cancel"),
]
