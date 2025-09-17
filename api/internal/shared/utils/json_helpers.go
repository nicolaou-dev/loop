package utils

import (
	"encoding/json"

	cartv1 "github.com/loopmart/loopmart/api/gen/cart/v1"
	checkoutv1 "github.com/loopmart/loopmart/api/gen/checkout/v1"
	orderv1 "github.com/loopmart/loopmart/api/gen/order/v1"
	productv1 "github.com/loopmart/loopmart/api/gen/product/v1"
)

// SelectedOption represents a variant's selected option in JSON
type SelectedOption struct {
	Name  string `json:"name"`
	Value string `json:"value"`
}

// SelectedOptionsToJSON converts protobuf selected options to JSON bytes
func SelectedOptionsToJSON(options []*productv1.SelectedOption) ([]byte, error) {
	if len(options) == 0 {
		return nil, nil
	}

	jsonOptions := make([]SelectedOption, len(options))
	for i, opt := range options {
		jsonOptions[i] = SelectedOption{
			Name:  opt.Name,
			Value: opt.Value,
		}
	}

	return json.Marshal(jsonOptions)
}

// JSONToSelectedOptions converts JSON bytes to protobuf selected options
func JSONToSelectedOptions(data []byte) ([]*productv1.SelectedOption, error) {
	if len(data) == 0 {
		return nil, nil
	}

	var jsonOptions []SelectedOption
	if err := json.Unmarshal(data, &jsonOptions); err != nil {
		return nil, err
	}

	options := make([]*productv1.SelectedOption, len(jsonOptions))
	for i, opt := range jsonOptions {
		options[i] = &productv1.SelectedOption{
			Name:  opt.Name,
			Value: opt.Value,
		}
	}

	return options, nil
}

// OrderSelectedOptionsToJSON converts order protobuf selected options to JSON bytes
func OrderSelectedOptionsToJSON(options []*orderv1.SelectedOption) ([]byte, error) {
	if len(options) == 0 {
		return nil, nil
	}

	jsonOptions := make([]SelectedOption, len(options))
	for i, opt := range options {
		jsonOptions[i] = SelectedOption{
			Name:  opt.Name,
			Value: opt.Value,
		}
	}

	return json.Marshal(jsonOptions)
}

// CheckoutSelectedOptionsToJSON converts checkout protobuf selected options to JSON bytes
func CheckoutSelectedOptionsToJSON(options []*checkoutv1.SelectedOption) ([]byte, error) {
	if len(options) == 0 {
		return nil, nil
	}

	jsonOptions := make([]SelectedOption, len(options))
	for i, opt := range options {
		jsonOptions[i] = SelectedOption{
			Name:  opt.Name,
			Value: opt.Value,
		}
	}

	return json.Marshal(jsonOptions)
}

// CartSelectedOptionsToJSON converts cart protobuf selected options to JSON bytes
func CartSelectedOptionsToJSON(options []*cartv1.SelectedOption) ([]byte, error) {
	if len(options) == 0 {
		return nil, nil
	}

	jsonOptions := make([]SelectedOption, len(options))
	for i, opt := range options {
		jsonOptions[i] = SelectedOption{
			Name:  opt.Name,
			Value: opt.Value,
		}
	}

	return json.Marshal(jsonOptions)
}