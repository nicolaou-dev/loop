import { Lock } from "lucide-react";
import { Comfortaa } from "next/font/google";
import { Checkbox } from "../ui/checkbox";

const comfortaa = Comfortaa({
  subsets: ["latin"],
});
export function RememberMe({
  saveDetails,
  setSaveDetails,
}: {
  saveDetails: boolean;
  setSaveDetails: (value: boolean) => void;
}) {
  return (
    <div>
      <div className="text-gray-500 mb-2 text-sm font-medium mt-2">
        Remember me
      </div>

      <div className="bg-blue-50 p-4 rounded-md">
        <div className="flex items-start space-x-3">
          <Checkbox
            id="save-details"
            checked={saveDetails}
            onCheckedChange={(checked) => setSaveDetails(checked === true)}
            className="mt-1 border-blue-400 shadow-none bg-white data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
          />
          <div className="flex-1">
            <label
              htmlFor="save-details"
              className="text-sm text-blue-700 cursor-pointer"
            >
              Save my details for a{" "}
              <span className="font-semibold">faster</span> checkout
            </label>
            {saveDetails && (
              <div>
                <p className="text-xs text-gray-500 mt-1">
                  Next time you check out you'll receive a code by text message
                  to securely purchase with loop pay
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  By continuing, you agree to Loop Pay's Privacy Policy and
                  Terms & Conditions
                </p>
                <div className="mb-0 text-gray-500 flex justify-between items-center w-full gap-0 mt-2 ">
                  <div className="flex items-center text-sm text-gray-500 gap-1">
                    <Lock className="w-3 h-3" /> Secure Payments
                  </div>
                  <p
                    className={`text-lg font-bold tracking-[-0.08em] ${comfortaa.className}`}
                  >
                    l
                    <span className="tracking-[-0.22em] ml-0.4 mr-[0.10em]">
                      oo
                    </span>
                    p
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
