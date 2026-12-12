from django.http import JsonResponse


def bad_request(request, exception):
    return JsonResponse({"code": "bad_request", "detail": "درخواست معتبر نیست."}, status=400)


def permission_denied(request, exception):
    return JsonResponse({"code": "permission_denied", "detail": "اجازهٔ دسترسی ندارید."}, status=403)


def not_found(request, exception):
    return JsonResponse({"code": "not_found", "detail": "مسیر درخواستی پیدا نشد."}, status=404)


def server_error(request):
    return JsonResponse({"code": "server_error", "detail": "خطایی در سرور رخ داد. دوباره تلاش کنید."}, status=500)
