from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from apps.rbac.permissions import RbacPermission, UsersListRbacPermission

from .models import User
from .permissions import IsElevatedStoreMember
from .serializers import (
    RegisterSerializer,
    StoreEmployeeCreateSerializer,
    StoreUserPatchSerializer,
    UserDirectPermissionsSerializer,
    UserSerializer,
)
from .tokens import CustomTokenObtainPairSerializer


class LoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (permissions.AllowAny,)
    serializer_class = RegisterSerializer


class UserDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_object(self):
        return self.request.user


class StoreUserListView(generics.ListAPIView):
    serializer_class = UserSerializer
    permission_classes = (permissions.IsAuthenticated, UsersListRbacPermission)

    def get_queryset(self):
        return User.objects.filter(store=self.request.user.store).order_by('-date_joined')


class StoreEmployeeCreateView(generics.CreateAPIView):
    serializer_class = StoreEmployeeCreateSerializer
    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'users.manage'

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class StoreEmployeeDetailView(generics.RetrieveUpdateAPIView):
    """Get or patch a store user (e.g. assign RBAC primary_role)."""

    permission_classes = (permissions.IsAuthenticated, RbacPermission)

    def get_rbac_permission(self):
        if self.request.method == 'GET':
            return 'users.view'
        return 'users.manage'

    def get_queryset(self):
        return User.objects.filter(store=self.request.user.store)

    def get_serializer_class(self):
        if self.request.method in ('PATCH', 'PUT'):
            return StoreUserPatchSerializer
        return UserSerializer


class UserDirectPermissionsView(APIView):
    """GET/PUT extra permission codenames for a store user (beyond primary_role)."""

    permission_classes = (permissions.IsAuthenticated, RbacPermission)
    rbac_permission = 'users.manage'

    def get(self, request, pk):
        from django.apps import apps

        target = User.objects.filter(store=request.user.store, pk=pk).first()
        if not target:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        UserPermission = apps.get_model('rbac', 'UserPermission')
        codes = list(
            UserPermission.objects.filter(user=target).values_list('permission__codename', flat=True)
        )
        return Response({'codenames': sorted(codes)})

    def put(self, request, pk):
        target = User.objects.filter(store=request.user.store, pk=pk).first()
        if not target:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
        ser = UserDirectPermissionsSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        ser.apply(target)
        return Response({'ok': True})


class LegacyAdminUserListView(generics.ListAPIView):
    """Backwards-compatible path used by older clients; scoped to store."""

    serializer_class = UserSerializer
    permission_classes = (permissions.IsAuthenticated, IsElevatedStoreMember)

    def get_queryset(self):
        return User.objects.filter(store=self.request.user.store).order_by('-date_joined')
