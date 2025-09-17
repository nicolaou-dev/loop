package address

import (
	"context"
	"database/sql"
	"fmt"

	"connectrpc.com/connect"
	"github.com/google/uuid"
	addressv1 "github.com/loopmart/loopmart/api/gen/address/v1"
	"github.com/loopmart/loopmart/api/internal/middleware"
	"github.com/loopmart/loopmart/api/internal/shared/db"
)

type AddressService struct {
	queries *db.Queries
}

func NewAddressService(queries *db.Queries) *AddressService {
	return &AddressService{
		queries: queries,
	}
}

func (s *AddressService) ListUserAddresses(
	ctx context.Context,
	req *connect.Request[addressv1.ListUserAddressesRequest],
) (*connect.Response[addressv1.ListUserAddressesResponse], error) {
	authCtx, err := middleware.GetAuthContext(ctx)
	if err != nil {
		return nil, connect.NewError(connect.CodeUnauthenticated, err)
	}

	addresses, err := s.queries.GetUserAddresses(ctx, authCtx.User.Id)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to get addresses: %w", err))
	}

	var protoAddresses []*addressv1.Address
	for _, addr := range addresses {
		protoAddresses = append(protoAddresses, dbAddressToProto(addr))
	}

	return connect.NewResponse(&addressv1.ListUserAddressesResponse{
		Addresses: protoAddresses,
	}), nil
}

func (s *AddressService) GetAddress(
	ctx context.Context,
	req *connect.Request[addressv1.GetAddressRequest],
) (*connect.Response[addressv1.GetAddressResponse], error) {
	authCtx, err := middleware.GetAuthContext(ctx)
	if err != nil {
		return nil, connect.NewError(connect.CodeUnauthenticated, err)
	}

	address, err := s.queries.GetUserAddress(ctx, db.GetUserAddressParams{
		ID:     uuid.MustParse(req.Msg.Id),
		UserID: authCtx.User.Id,
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("address not found"))
		}
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to get address: %w", err))
	}

	return connect.NewResponse(&addressv1.GetAddressResponse{
		Address: dbAddressToProto(address),
	}), nil
}

func (s *AddressService) CreateAddress(
	ctx context.Context,
	req *connect.Request[addressv1.CreateAddressRequest],
) (*connect.Response[addressv1.CreateAddressResponse], error) {
	authCtx, err := middleware.GetAuthContext(ctx)
	if err != nil {
		return nil, connect.NewError(connect.CodeUnauthenticated, err)
	}

	// Check if this is the first address for the user
	existing, _ := s.queries.GetUserAddresses(ctx, authCtx.User.Id)
	isDefault := len(existing) == 0 || req.Msg.IsDefault

	var line2 *string
	if req.Msg.Line2 != "" {
		line2 = &req.Msg.Line2
	}

	var phone *string
	if req.Msg.Phone != "" {
		phone = &req.Msg.Phone
	}

	address, err := s.queries.CreateUserAddress(ctx, db.CreateUserAddressParams{
		UserID:     authCtx.User.Id,
		Label:      nil,
		Name:       req.Msg.Name,
		Line1:      req.Msg.Line1,
		Line2:      line2,
		City:       req.Msg.City,
		PostalCode: req.Msg.PostalCode,
		Country:    req.Msg.Country,
		Phone:      phone,
		IsDefault:  &isDefault,
	})
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to create address: %w", err))
	}

	return connect.NewResponse(&addressv1.CreateAddressResponse{
		Address: &addressv1.Address{
			Id:         address.ID.String(),
			Name:       address.Name,
			Line1:      address.Line1,
			Line2:      req.Msg.Line2,
			City:       address.City,
			PostalCode: address.PostalCode,
			Country:    address.Country,
			Phone:      req.Msg.Phone,
			IsDefault:  isDefault,
		},
	}), nil
}

func (s *AddressService) UpdateAddress(
	ctx context.Context,
	req *connect.Request[addressv1.UpdateAddressRequest],
) (*connect.Response[addressv1.UpdateAddressResponse], error) {
	authCtx, err := middleware.GetAuthContext(ctx)
	if err != nil {
		return nil, connect.NewError(connect.CodeUnauthenticated, err)
	}

	addressID := uuid.MustParse(req.Msg.Id)

	// First verify the address belongs to the user
	_, err = s.queries.GetUserAddress(ctx, db.GetUserAddressParams{
		ID:     addressID,
		UserID: authCtx.User.Id,
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("address not found"))
		}
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to verify address: %w", err))
	}

	var line2 *string
	if req.Msg.Line2 != "" {
		line2 = &req.Msg.Line2
	}

	var phone *string
	if req.Msg.Phone != "" {
		phone = &req.Msg.Phone
	}

	address, err := s.queries.UpdateUserAddress(ctx, db.UpdateUserAddressParams{
		ID:         addressID,
		Name:       req.Msg.Name,
		Line1:      req.Msg.Line1,
		Line2:      line2,
		City:       req.Msg.City,
		PostalCode: req.Msg.PostalCode,
		Country:    req.Msg.Country,
		Phone:      phone,
		IsDefault:  &req.Msg.IsDefault,
	})
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to update address: %w", err))
	}

	return connect.NewResponse(&addressv1.UpdateAddressResponse{
		Address: dbAddressToProto(address),
	}), nil
}

func (s *AddressService) DeleteAddress(
	ctx context.Context,
	req *connect.Request[addressv1.DeleteAddressRequest],
) (*connect.Response[addressv1.DeleteAddressResponse], error) {
	authCtx, err := middleware.GetAuthContext(ctx)
	if err != nil {
		return nil, connect.NewError(connect.CodeUnauthenticated, err)
	}

	addressID := uuid.MustParse(req.Msg.Id)

	// First verify the address belongs to the user
	_, err = s.queries.GetUserAddress(ctx, db.GetUserAddressParams{
		ID:     addressID,
		UserID: authCtx.User.Id,
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, connect.NewError(connect.CodeNotFound, fmt.Errorf("address not found"))
		}
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to verify address: %w", err))
	}

	err = s.queries.DeleteUserAddress(ctx, addressID)
	if err != nil {
		return nil, connect.NewError(connect.CodeInternal, fmt.Errorf("failed to delete address: %w", err))
	}

	return connect.NewResponse(&addressv1.DeleteAddressResponse{}), nil
}

func dbAddressToProto(addr db.UserAddress) *addressv1.Address {
	protoAddr := &addressv1.Address{
		Id:         addr.ID.String(),
		Name:       addr.Name,
		Line1:      addr.Line1,
		City:       addr.City,
		PostalCode: addr.PostalCode,
		Country:    addr.Country,
	}

	if addr.Line2 != nil {
		protoAddr.Line2 = *addr.Line2
	}

	if addr.Phone != nil {
		protoAddr.Phone = *addr.Phone
	}

	if addr.IsDefault != nil {
		protoAddr.IsDefault = *addr.IsDefault
	}

	return protoAddr
}
