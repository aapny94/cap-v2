import { Typography } from "@mui/material";
import { useEffect, useState } from "react";
import iconLogo from "../assets/iconLogo.png";
import { fetchCurrentUser } from "../api/userApi";
import userDefault from "../assets/userrDefault.jpg";
import { fetchOrganizations } from "../api/companyApi";

function Header() {
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let isMounted = true;
    fetchCurrentUser()
      .then((data) => {
        if (isMounted) setUser(data);
      })
      .catch(() => {
        if (isMounted) setUser(null);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setNow(new Date());
    }, 60 * 1000);

    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    let isMounted = true;
    fetchOrganizations()
      .then((data) => {
        const firstOrg = data?.data?.[0] || data?.[0] || null;
        if (isMounted) setCompany(firstOrg);
      })
      .catch(() => {
        if (isMounted) setCompany(null);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const rawAvatarUrl =
    user?.avatar?.url ||
    user?.avatar?.data?.attributes?.url ||
    user?.profilePicture?.url ||
    user?.profilePicture?.data?.attributes?.url ||
    "";
  const baseUrl = import.meta.env.VITE_STRAPI_URL || "";
  const avatarUrl = rawAvatarUrl
    ? /^https?:\/\//i.test(rawAvatarUrl)
      ? rawAvatarUrl
      : `${baseUrl}${rawAvatarUrl}`
    : userDefault;

  const rawCompanyLogoUrl =
    company?.icon_logo?.url ||
    company?.icon_logo?.[0]?.url ||
    company?.icon_logo?.data?.url ||
    company?.icon_logo?.data?.attributes?.url ||
    company?.icon_logo?.data?.[0]?.url ||
    company?.icon_logo?.data?.[0]?.attributes?.url ||
    "";
  const companyLogoUrl = rawCompanyLogoUrl
    ? /^https?:\/\//i.test(rawCompanyLogoUrl)
      ? rawCompanyLogoUrl
      : `${baseUrl}${rawCompanyLogoUrl}`
    : iconLogo;
  const companyName = company?.company_name || "Stacka";
  const formattedDate = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(now);
  const formattedTime = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  })
    .format(now)
    .toLowerCase();
  const formattedTimestamp = `${formattedDate} | ${formattedTime}`;

  return (
    <>
      <div
        style={{
          display: "flex",
          width: "100%",
          alignItems: "center",
          justifyContent: "space-between", // ✅ THIS
          padding: "1rem",
          boxSizing: "border-box",
        }}
      >
        {/* LEFT */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <img
            src={companyLogoUrl}
            alt=""
            style={{ width: "3.5rem", height: "3.5rem", objectFit: "contain" }}
          />
          <Typography variant="h5" style={{ margin: 0, fontSize: "1.2rem" }}>
            {companyName}
          </Typography>
        </div>

        {/* RIGHT */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            justifyContent: "flex-end",
          }}
        >
          <div  style={{ justifyContent: "end", alignItems: "end", display: "flex", flexDirection: "column", marginRight: "0.5rem" }}>
            <Typography variant="h5" style={{ margin: 0, fontSize: "1.1rem" }}>
              Welcome, {user?.name || "User"}
            </Typography>
            <Typography variant="h5" style={{ margin: 0, fontSize: ".9rem" }}>
              <time dateTime={now.toISOString()}>{formattedTimestamp}</time>
            </Typography>
          </div>

          {avatarUrl && (
            <img
              src={avatarUrl}
              alt=""
              style={{
                width: "3rem",
                border: "0.1px solid #929292",
                padding: "0.2rem",
                height: "3rem",
                borderRadius: "50%",
                objectFit: "cover",
              }}
            />
          )}
        </div>
      </div>
    </>
  );
}
export default Header;
